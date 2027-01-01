import re

import io

import json

import uuid

import zipfile

import threading

import os

import shutil

import subprocess

import tempfile

import time

from httpx import TransportError

from pathlib import Path

from datetime import datetime

from decimal import Decimal, InvalidOperation, ROUND_HALF_UP

from flask import Flask, redirect, request, send_file, send_from_directory, jsonify, g, abort

from functools import wraps

from supabase import create_client

from dotenv import load_dotenv

from docxtpl import DocxTemplate
from jinja2 import Environment, StrictUndefined

from num2words import num2words

# python-docx — used to build the Key Provisions Summary directly (no .docx

# template needed), so it works for every state without a separate template file.

from docx import Document as PyDocxDocument

from docxcompose.composer import Composer

from docx.shared import Inches, Pt

from docx.enum.text import WD_ALIGN_PARAGRAPH

from docx.oxml.ns import qn

from docx.oxml import OxmlElement

app = Flask(__name__, static_folder="static", static_url_path="/static")

BASE_DIR = Path(__file__).parent

# Load webapp/.env locally. Railway-provided variables take precedence.

load_dotenv(dotenv_path=BASE_DIR / ".env", override=False)

# Supabase credentials must be set in Railway Variables, not committed in Git.

SUPABASE_URL = os.environ["SUPABASE_URL"]

SUPABASE_PUBLISHABLE_KEY = os.environ["SUPABASE_PUBLISHABLE_KEY"]

SUPABASE_SECRET_KEY = os.environ["SUPABASE_SECRET_KEY"]

_auth_client = create_client(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)

_db = create_client(SUPABASE_URL, SUPABASE_SECRET_KEY)

# Public demo lead capture endpoint (separate from authenticated loan routes).
from demo_requests import register_demo_requests
register_demo_requests(app, _db)

def retry_read(operation, *, stage):
    """Retry transient HTTP transport failures on read-only operations only.

    Do not retry mutations, document credit consumption, or the route handler.
    Never convert failed verification into granted access.
    """
    for attempt in range(3):
        try:
            return operation()
        except TransportError as exc:
            if attempt == 2:
                raise
            app.logger.warning(
                "%s transient connection failure (%s), retry %d/2",
                stage, type(exc).__name__, attempt + 1,
            )
            time.sleep((0.2, 0.5)[attempt])


def require_auth(handler):

    """Validate an access token before any private loan operation."""

    @wraps(handler)

    def protected(*args, **kwargs):

        header = request.headers.get("Authorization", "")

        scheme, _, token = header.partition(" ")

        if scheme.lower() != "bearer" or not token.strip():

            return jsonify({"error": "Sign in required."}), 401

        try:

            response = retry_read(
                lambda: _auth_client.auth.get_user(token.strip()), stage="Session verification",
            )

            if not response.user:

                return jsonify({"error": "Invalid session."}), 401

            g.user_id = str(response.user.id)
            g.user_email_confirmed = bool(getattr(response.user, "email_confirmed_at", None))

        except TransportError as exc:
            app.logger.warning("Session verification unavailable: %s", type(exc).__name__)
            return jsonify(error="Connection to authentication is temporarily unavailable. Please try again.",
                           code="auth_connection_unavailable"), 503

        except Exception:

            return jsonify({"error": "Invalid or expired session."}), 401

        return handler(*args, **kwargs)

    return protected

# Stripe billing and workspace access. Billing endpoints remain accessible
# after sign-in even if the user has not subscribed.
from billing import register_billing

resolve_billing_access = register_billing(app, _db, require_auth)

from beta_routes import register_beta_routes
register_beta_routes(app, _db, require_auth)


def require_workspace_access(handler):
    """Protect every paid workspace API; never rely on frontend routing."""
    @require_auth
    @wraps(handler)
    def entitled(*args, **kwargs):
        try:
            # resolve_billing_access performs entitlement/usage reads, not
            # purchases or document allowance consumption.
            access = retry_read(
                lambda: resolve_billing_access(g.user_id), stage="Workspace entitlement",
            )
        except Exception as exc:
            app.logger.warning("Workspace entitlement check failed: %s", type(exc).__name__)
            return jsonify(error="Unable to verify workspace access. The billing or database connection may be temporarily unavailable. Please try again.",
                           code="workspace_access_unavailable"), 503
        if not access.get("allowed"):
            return jsonify(error="A subscription or approved beta grant is required. Open Settings > Billing.",
                           code="subscription_required"), 402
        g.billing_access = access
        return handler(*args, **kwargs)
    return entitled


def require_new_loan_access(handler):
    """Prelim extraction creates a new loan; avoid AI calls without a package."""
    @require_workspace_access
    @wraps(handler)
    def authorized(*args, **kwargs):
        access = g.billing_access
        if access.get("access_type") == "package" and not access.get("packages_available"):
            return jsonify(error="Purchase another loan package before starting a new preliminary import."), 402
        if access.get("access_type") == "paid" and not access.get("monthly_remaining"):
            return jsonify(error="Your monthly new-loan allowance has been used."), 402
        return handler(*args, **kwargs)
    return authorized


def allocate_subscription_loan(loan_id, *, create=False, label="", fields=None):
    access = g.billing_access
    return _db.rpc("allocate_subscription_package", {
        "p_user_id":str(g.user_id), "p_mode":access["mode"], "p_plan":access["plan_id"],
        "p_period_start":access["period_start"], "p_period_end":access["period_end"],
        "p_loan_id":str(loan_id), "p_create":create,
        "p_label":label, "p_fields":fields or {},
    }).execute().data is True


def require_document_access(*, full_package=False):
    """Grant one final package to Pay As You Go, and meter new monthly loans.
    Construct the response first: failed rendering must not consume a download.
    """
    def decorate(handler):
        @require_workspace_access
        @wraps(handler)
        def protected(loan_id, *args, **kwargs):
            access = g.billing_access
            try:
                uuid.UUID(str(loan_id))
            except (ValueError,TypeError,AttributeError):
                return jsonify(error="Loan not found"),404
            params = {"p_user_id":str(g.user_id), "p_mode":access["mode"], "p_loan_id":str(loan_id)}
            if access["access_type"] == "package":
                if not full_package:
                    return jsonify(error="Pay As You Go includes one standard Full Set/ZIP download. Previews and standalone document downloads are available with subscription or Beta."),402
                if _db.rpc("package_download_ready", params).execute().data is not True:
                    return jsonify(error="This loan has no unused package download."),402
            result = handler(loan_id,*args,**kwargs)
            # The existing success paths return a Flask send_file response.
            # A non-200 or (json, error-code) response cannot spend a credit.
            if getattr(result,"status_code",None) == 200:
                try:
                    if access["access_type"] == "package":
                        permitted = _db.rpc("consume_package_download", params).execute().data is True
                        error = "This package was already downloaded or its purchase was reversed."
                    elif access["access_type"] == "paid":
                        permitted = allocate_subscription_loan(loan_id)
                        error = "Your monthly new-loan package allowance has been used."
                    else:
                        permitted = True
                    if not permitted:
                        result.close()
                        return jsonify(error=error),402
                except Exception as exc:
                    result.close()
                    app.logger.warning("Document entitlement finalization failed: %s",type(exc).__name__)
                    return jsonify(error="Unable to verify your package allowance."),503
            return result
        return protected
    return decorate


# AI preliminary title report extraction. This endpoint uses the same
# authenticated Supabase session as the private loan endpoints.
# It remains disabled until PRELIM_ENABLED=1 and OPENAI_API_KEY are configured.
try:
    from prelim_import import register_prelim_routes
except ModuleNotFoundError as exc:
    if exc.name not in ("prelim_import", "pypdf"):
        raise
    app.logger.warning("Prelim extraction is unavailable: install prelim_import.py and pypdf.")

    @app.post("/api/prelim/extract")
    @require_workspace_access
    def prelim_dependencies_missing():
        return jsonify(error="Prelim extraction is not installed on the server. Install the prelim module and its dependencies."), 503
else:
    register_prelim_routes(app, require_new_loan_access)


def user_loan(loan_id):

    """Always scope backend secret-key queries to authenticated ownership."""

    try:

        uuid.UUID(str(loan_id))

    except (ValueError, AttributeError, TypeError):

        return None

    access = getattr(g, "billing_access", {})
    if access.get("access_type") == "package":
        allowed = _db.rpc("package_loan_allowed", {
            "p_user_id": str(g.user_id), "p_mode": access["mode"], "p_loan_id": str(loan_id),
        }).execute().data
        if allowed is not True:
            return None

    result = (_db.table("loans")

              .select("id,label,fields")

              .eq("id", loan_id)

              .eq("user_id", g.user_id)

              .limit(1)

              .execute())

    return result.data[0] if result.data else None

# =====================

# TEMPLATE FILES

# =====================

# TX/GA use the same workspace and document access rules as all other states.
# These fields express the actual transaction scope supported by the templates.
# Keep the legacy key names so existing saved loans retain their selected values.
TX_GA_STATES = {"TX": "Texas", "GA": "Georgia"}
TX_GA_SCOPE_FIELDS = (
    "REVIEW_BUSINESS_PURPOSE", "REVIEW_NON_OWNER_OCCUPIED",
)

def document_state(value):
    state = str(value or "FL").strip().upper()
    return {"TEXAS": "TX", "GEORGIA": "GA"}.get(state, state)


@app.get("/api/template-capabilities")
@require_workspace_access
def template_capabilities():
    response = jsonify(
        available_states=list(TEMPLATES_BY_STATE),
        review_states=list(TX_GA_STATES),  # legacy-client compatibility only
    )
    response.headers["Cache-Control"] = "no-store, private"
    return response


TEMPLATES_BY_STATE = {
    "TX": {"Full Set": "texas_full_set.docx"},
    "GA": {"Full Set": "georgia_full_set.docx"},
    "TN": {"Full Set": "tennessee_full_set.docx"},

    "FL": {

        "Note": "note_template.docx",

        "Agreement": "template_agreement.docx",

        "Boiler": "boiler_template.docx",

        "Mortgage": "template_mortgage.docx",

        "Oral Disclosure": "oral_disclosure_fl_template.docx",

        "Guaranty": "guaranty_template.docx",
        "Servicing": "servicing_template.docx",
        "Lender Disclosure": "lender_disclosure_template.docx",

    },

    "CA": {

        "Note": "ca_note_template.docx",

        "Agreement": "ca_agreement_template.docx",

        "Deed of Trust": "deed_of_trust_template.docx",

        "Servicing": "servicing_template.docx",

        "Boiler": "ca_boiler_template.docx",

        "Oral Disclosure": "oral_disclosure_ca_template.docx",

        # Shared lender disclosure statement.

        "Lender Disclosure": "lender_disclosure_template.docx",

    },

}

# Templates included in the full generated package for every supported state.

# Keep full_set.docx in the same directory as the other Word templates.

# Ordered sections for the combined California closing document.

# "Agreement" corresponds to ca_agreement_template.docx (Security Agreement).

CA_COMBINED_DOCUMENT_ORDER = (

    "Note",

    "Deed of Trust",

    "Agreement",

    "Boiler",

    "Oral Disclosure",

)

FULL_SET_BY_STATE = {
    "FL": "full_set.docx", "TN": "tennessee_full_set.docx",
    "TX": "texas_full_set.docx", "GA": "georgia_full_set.docx",
}

COMMON_TEMPLATES = {

    "Full Set": "full_set.docx",

}

# Which doc in each state's package is the "lender instructions" /

# servicing document — the one a lender needs on its own, separate from

# the full closing package. Used by the standalone generate button.

LENDER_INSTRUCTIONS_DOC_KEY = {

    "FL": "Servicing",

    "CA": "Servicing",

}

# Which doc in each state's package is the standalone "lender disclosure"

# document. Both states use the shared template; verify state applicability.

LENDER_DISCLOSURE_DOC_KEY = {
    "FL": "Lender Disclosure",

    "CA": "Lender Disclosure",

}

ALL_FIELDS = [

    "STATE",

    "LOAN_NUMBER", "LOAN_AMOUNT", "INTEREST_RATE", "MONTHLY_PAYMENT",

    "NUMBER_OF_PAYMENTS",

    "BALLOON_PAYMENT", "COMMISSION", "DEFAULT_RATE",

    "NOTE_DATE", "CLOSING_DATE", "FIRST_PAYMENT", "MATURITY_DATE",

    "SERVICING_DATE",

    "PROPERTY_ADDRESS", "PROPERTY_CITY", "PROPERTY_STATE", "PROPERTY_ZIP",

    "COUNTY", "APN", "TITLE_NUMBER", "TRUSTEE", "CITY", "INTEREST_COMMENCE",
    "LEGAL_DESCRIPTION", "VENUE_COUNTY",
    *TX_GA_SCOPE_FIELDS, "REVIEW_TX_NON_HOMESTEAD", "REVIEW_SAMPLE_CONFIRMED",

    "LOAN_POSITION", "PROPERTY_TYPE", "TAX_ID", "BORROWER_1", "BORROWER_2",

    "VESTING", "MAILING_ADDRESS", "SIGNATURE_FOOTER", "SIGNATURE_TITLE",

    "SIGNATURE_FOOTER_2", "SIGNATURE_TITLE_2",

    "LENDER", "LENDER_NAME", "LENDER_ADDRESS", "LENDER_OWNERSHIP",

    "LENDER_ENTITY_DESCRIPTION",

    "BROKERAGE", "DRE", "TAX_ID_2",

    "BROKERAGE_NAME", "BROKERAGE_ADDRESS", "BROKERAGE_CITYSTATEZIP", "TRUSTEE_ADDRESS",

    "BROKERAGE_PHONE", "BROKERAGE_FAX", "BROKER_REPRESENTATIVE", "BROKERAGE_REP", "NMLS",

    "SERVICER", "SERVICER_ADDRESS",

    # Lender Disclosure (CA) fields

    "LOAN_TERM", "LTV", "MARKET_VALUE", "CURRENT_ENCUMBRANCE",

    "FUTURE_ENCUMBRANCE", "FUTURE_EQUITY", "GROSS_INCOME", "GROSS_SALARY",

    "MONTHLY_EXPENSES", "ESCROW_NAME", "ESCROW_ADDRESS",

    # California RE 851A lender / purchaser disclosure fields

    "LENDER_SHARE_AMOUNT",

    "LENDER_INTEREST_RATE",

    "LENDER_PAYMENT_AMOUNT",

    "LENDER_BALLOON_PAYMENT",

    "SERVICING_FEE",

    "SERVICER_PHONE",

    "APPRAISER_NAME",

    "APPRAISAL_DATE",

    "APPRAISER_ADDRESS",

    "ANNUAL_PROPERTY_TAXES",

    "PROPERTY_SQFT",

    "PROPERTY_AGE",

    "FRAME_TYPE",

    "BORROWER_OCCUPATION",

    "BORROWER_OCCUPATION_2",

    "BORROWER_EMPLOYER",

    "BORROWER_EMPLOYER_2",

    "BORROWER_AGE",

    "BORROWER_AGE_2",

    "MAILING_ADDRESS_2",

    "GROSS_SALARY_2",

    "CURRENT_LOAN_POSITION",

    "CURRENT_INTEREST_RATE",

    "CURRENT_LOAN_AMOUNT",

    "CURRENT_LOAN_BALANCE",

    "CURRENT_MONTHLY_PAYMENT",

    "CURRENT_MATURITY_DATE",

    "CURRENT_BALLOON_PAYMENT",

    "LENDER_COSTS_TOTAL",

    "BORROWER_COSTS_TOTAL",

    "SENIOR_REMAINING_TOTAL",

    "SENIOR_EXPECTED_TOTAL",

    "LTV_TOTAL_SENIOR",

    "LTV_TOTAL_DEBT",

    "BROKER_CAPACITY",

    "SERVICING_ARRANGEMENT",

    "BORROWER_BANKRUPTCY",

    "APPRAISER_RELATIONSHIP",

    "PROPERTY_OWNER_OCCUPIED",

    "PROPERTY_TAXES_DELINQUENT",

    "PROPERTY_TAXES_DELINQUENT_AMOUNT",

    "PROPERTY_TAXES_SOURCE",

    "ESTIMATED_GROSS_ANNUAL_PROPERTY_INCOME",

    "ESTIMATED_NET_ANNUAL_PROPERTY_INCOME",

    "BORROWER_EMPLOYMENT_YEARS",

    "BORROWER_EMPLOYMENT_YEARS_2",

    "BROKER_SIGNATURE_DATE",

    "LENDER_SIGNATURE_DATE",



    # FL Note — Section 5 prepayment/penalty block

    "PREPAID_PAYMENTS", "FIRST_PREPAID_MONTH", "LAST_PREPAID_MONTH",

    "FIRST_PAYMENT_DUE",

    # California Note (October 30, 2026)

    "PREPAYMENT_PENALTY", "PREPAID_NUMBER_MONTHS",

    "FIRST_PREPAID", "LAST_PREPAID", "FIRST_PAYMENT_DATE",

    # Key Provisions Summary (FL + CA) — fields that don't already exist

    # elsewhere in the package but are needed for the one-page cover sheet.

    "GUARANTOR", "GUARANTOR_RECOURSE", "IMPOUNDS", "PREPAYMENT_PREMIUM",

    # Interest-only schedule / California Note conditional language

    "PAYMENT_STRUCTURE", "DEFERRED_INTEREST",

]

CURRENCY_FIELDS = [

    "LOAN_AMOUNT",

    "MONTHLY_PAYMENT",

    "BALLOON_PAYMENT",

    "COMMISSION",

    "PREPAID_INTEREST",

    "MARKET_VALUE",

    "CURRENT_ENCUMBRANCE",

    "FUTURE_ENCUMBRANCE",

    "FUTURE_EQUITY",

    "GROSS_INCOME",

    "GROSS_SALARY",

    "MONTHLY_EXPENSES",

    "PREPAID_PAYMENTS",

    "LENDER_SHARE_AMOUNT",

    "LENDER_PAYMENT_AMOUNT",

    "LENDER_BALLOON_PAYMENT",

    "SERVICING_FEE",

    "ANNUAL_PROPERTY_TAXES",

    "GROSS_SALARY_2",

    "CURRENT_LOAN_AMOUNT",

    "CURRENT_LOAN_BALANCE",

    "CURRENT_MONTHLY_PAYMENT",

    "CURRENT_BALLOON_PAYMENT",

    "LENDER_COSTS_TOTAL",

    "BORROWER_COSTS_TOTAL",

    "SENIOR_REMAINING_TOTAL",

    "SENIOR_EXPECTED_TOTAL",

    "LTV_TOTAL_SENIOR",

    "LTV_TOTAL_DEBT",

    "PROPERTY_TAXES_DELINQUENT_AMOUNT",

    "ESTIMATED_GROSS_ANNUAL_PROPERTY_INCOME",

    "ESTIMATED_NET_ANNUAL_PROPERTY_INCOME",

]

# =====================

# PAYMENT SCHEDULE TABLE (Note, Section 3)

#

# Unlike everything in ALL_FIELDS, this is a *list* — one entry per row of

# the payments table, so a loan can have as many rate/payment tiers as it

# needs. It lives in the same fields dict under the key "PAYMENT_ROWS".

#

# In note_template.docx the table body is a docxtpl row loop:

#

#   row: {%tr for row in PAYMENT_ROWS %}

#   row: {{ row.COUNT }} | {{ row.DESCRIPTION }} | {{ row.RATE }} | {{ row.AMOUNT }}

#   row: {%tr endfor %}

#

# The two tag rows are removed at render time. row.START is also available

# if the template keeps "Monthly Beginning" as literal text in the cell.

#

# A template that still uses the older fixed two-row table works too — that

# version reads the flat NUMBER_OF_PAYMENTS / MONTHLY_PAYMENT / INTEREST_RATE

# fields instead, and simply ignores PAYMENT_ROWS.

# =====================

PAYMENT_ROW_FIELDS = ["COUNT", "START", "DESCRIPTION", "RATE", "AMOUNT"]

def empty_payment_row():

    return {name: "" for name in PAYMENT_ROW_FIELDS}

def clean_payment_rows(raw):

    """Coerce whatever came in over the wire into a list of string-only row dicts."""

    rows = []

    if not isinstance(raw, list):

        return rows

    for item in raw:

        if not isinstance(item, dict):

            continue

        rows.append({

            name: str(item.get(name, "") or "").strip()

            for name in PAYMENT_ROW_FIELDS

        })

    return rows

# RE 851A seven-column addendum. This is intentionally separate from

# PAYMENT_ROWS: lender yield, payment and fractional share can differ from

# the borrower's contractual amounts.

LENDER_DISCLOSURE_ROW_FIELDS = (

    "COUNT", "START", "BORROWER_RATE", "BORROWER_PAYMENT",

    "LENDER_RATE", "LENDER_PAYMENT", "LENDER_SHARE",

)



def clean_lender_disclosure_rows(raw):

    if not isinstance(raw, list):

        return []

    if len(raw) > 100:

        raise ValueError("Lender disclosure payment schedule exceeds 100 rows.")

    result = []

    for item in raw:

        if not isinstance(item, dict):

            continue

        result.append({k: str(item.get(k, "") or "").strip()

                       for k in LENDER_DISCLOSURE_ROW_FIELDS})

    return result



def build_lender_disclosure_rows(fields):

    rows = clean_lender_disclosure_rows(fields.get("LENDER_DISCLOSURE_ROWS"))

    if not rows:

        raise ValueError("Add lender disclosure payment rows before generating RE 851A.")

    prepared = []

    for idx, row in enumerate(rows, 1):

        if not any(row.values()):

            continue

        if not row["COUNT"].isdigit() or int(row["COUNT"]) < 1:

            raise ValueError(f"Disclosure row {idx}: invalid number of payments.")

        if parse_date(row["START"]) is None:

            raise ValueError(f"Disclosure row {idx}: invalid start date.")

        for name in ("BORROWER_RATE", "LENDER_RATE"):

            val = _decimal_amount(row[name])

            if val is None or not 0 <= val <= 100:

                raise ValueError(f"Disclosure row {idx}: enter a valid {name} percentage.")

        for name in ("BORROWER_PAYMENT", "LENDER_PAYMENT", "LENDER_SHARE"):

            val = _decimal_amount(row[name])

            if val is None or val < 0:

                raise ValueError(f"Disclosure row {idx}: enter a valid {name} amount.")

        prepared.append({

            "COUNT": row["COUNT"],

            "START": parse_date(row["START"]).strftime("%m/%d/%Y"),

            "BORROWER_RATE": percent(row["BORROWER_RATE"]),

            "BORROWER_PAYMENT": money(row["BORROWER_PAYMENT"]),

            "LENDER_RATE": percent(row["LENDER_RATE"]),

            "LENDER_PAYMENT": money(row["LENDER_PAYMENT"]),

            "LENDER_SHARE": money(row["LENDER_SHARE"]),

        })

    if not prepared:

        raise ValueError("At least one completed lender disclosure payment row is required.")

    return prepared



# =====================

# STORAGE

# loans_data.json looks like:

# {

#   "<uuid>": {"label": "Ramirez / 92nd", "fields": {"LOAN_NUMBER": "...", ...}},

#   ...

# }

# =====================

def empty_fields():

    fields = {name: "" for name in ALL_FIELDS}

    fields["STATE"] = "FL"  # sensible default; user can select any supported state

    fields["PAYMENT_STRUCTURE"] = "interest_only"

    fields["PAYMENT_ROWS"] = []

    fields["LENDER_DISCLOSURE_ROWS"] = []

    return fields

def default_label(fields):

    """Auto-suggest a short tab label from signer/property, e.g. 'Ruiz / Central Ave'."""

    signer = (fields.get("SIGNATURE_FOOTER") or "").strip()

    address = (fields.get("PROPERTY_ADDRESS") or "").strip()

    # Last word of the signer's name (surname), skipping trailing punctuation

    name_part = signer.split()[-1].strip(",.") if signer else ""

    street_part = ""

    if address:

        # crude: drop leading house number/unit tokens, take the next word or two

        parts = address.split(",")[0].split()

        street_words = [p for p in parts if not any(ch.isdigit() for ch in p)]

        street_part = " ".join(street_words[:2])

    if name_part and street_part:

        return f"{name_part} / {street_part}"

    return name_part or street_part or "New Loan"

# =====================

# DOCUMENT GENERATION HELPERS

# =====================

def spell_dollars(amount):

    dollars = int(float(amount))

    cents = round((float(amount) - dollars) * 100)

    words = num2words(dollars, to="cardinal")

    words = re.sub(r"\band\b", "", words)

    words = re.sub(r"\s+", " ", words).strip()

    words = words.title()

    return f"{words} and {cents:02d}/100 Dollars"

def ordinal(n):

    n = int(n)

    if 11 <= (n % 100) <= 13:

        suffix = "th"

    else:

        suffix = {1: "st", 2: "nd", 3: "rd"}.get(n % 10, "th")

    return f"{n}{suffix}"

# Accepted ways a date might get typed into the form. The Deed of Trust

# dateline depends on NOTE_DATE parsing cleanly, so be generous here —

# a stray missing comma used to blank the whole "made this ___ day of ___".

DATE_FORMATS = [

    "%B %d, %Y",   # August 11, 2026

    "%B %d %Y",    # August 11 2026

    "%b %d, %Y",   # Aug 11, 2026

    "%b %d %Y",    # Aug 11 2026

    "%m/%d/%Y",    # 08/11/2026

    "%m/%d/%y",    # 08/11/26

    "%m-%d-%Y",    # 08-11-2026

    "%Y-%m-%d",    # 2026-08-11

]

def parse_date(value):

    """Parse a user-entered date in any of the common formats. None if unparseable."""

    raw = str(value or "").strip()

    if not raw:

        return None

    for fmt in DATE_FORMATS:

        try:

            return datetime.strptime(raw, fmt)

        except ValueError:

            continue

    return None

def long_date(dt):

    """Render a datetime as 'August 11, 2026' (no zero-padded day)."""

    return f"{dt.strftime('%B')} {dt.day}, {dt.year}"

def money(value):

    """'1200' -> '$1,200.00'. Returns the input untouched if it isn't a number."""

    raw = str(value or "").strip().replace("$", "").replace(",", "")

    if not raw:

        return ""

    try:

        return "${:,.2f}".format(float(raw))

    except ValueError:

        return str(value).strip()

def percent(value):

    """'6' -> '6%'. Leaves an already-suffixed value alone."""

    raw = str(value or "").strip()

    if not raw:

        return ""

    return raw if raw.endswith("%") else f"{raw}%"

def build_payment_rows(fields):

    """Render saved payment tiers and exactly one balloon row for CA notes.

    Existing saved balloon rows are removed from the CA schedule and replaced

    with a row built from the loan's balloon fields. Other states preserve

    their stored rows unchanged.

    """

    rows = []

    existing_balloon = None

    state = str(fields.get("STATE") or "").strip().upper()

    for row in clean_payment_rows(fields.get("PAYMENT_ROWS")):

        if not any(row.values()):

            continue

        start_dt = parse_date(row["START"])

        start = start_dt.strftime("%m/%d/%Y") if start_dt else row["START"]

        description = row["DESCRIPTION"]

        if description:

            date_pattern = (

                r"\b(?:January|February|March|April|May|June|July|"

                r"August|September|October|November|December)"

                r"\s+\d{1,2},?\s+\d{4}\b"

            )

            def normalize_description_date(match):

                parsed = parse_date(match.group(0))

                return parsed.strftime("%m/%d/%Y") if parsed else match.group(0)

            description = re.sub(

                date_pattern, normalize_description_date, description,

                flags=re.IGNORECASE,

            )

        elif start:

            description = f"Monthly Beginning {start}"

        formatted = {

            "COUNT": row["COUNT"],

            "START": start,

            "DESCRIPTION": description,

            "RATE": percent(row["RATE"]),

            "AMOUNT": money(row["AMOUNT"]),

        }

        if state == "CA" and re.search(r"\b(?:balloon|payoff)\b", description, re.I):

            # Legacy entries may already contain the balloon; never duplicate it.

            if existing_balloon is None:

                existing_balloon = formatted

        else:

            rows.append(formatted)

    if state == "CA":

        balloon_amount = str(fields.get("BALLOON_PAYMENT") or "").strip()

        maturity_raw = str(fields.get("MATURITY_DATE") or "").strip()

        maturity_dt = parse_date(maturity_raw)

        maturity = maturity_dt.strftime("%m/%d/%Y") if maturity_dt else maturity_raw

        if balloon_amount and maturity:

            rows.append({

                "COUNT": "1",

                "START": maturity,

                "DESCRIPTION": f"Balloon Due {maturity}",

                "RATE": percent(fields.get("INTEREST_RATE")),

                "AMOUNT": money(balloon_amount),

            })

        elif existing_balloon is not None:

            # Never fabricate missing balloon terms; preserve the entered row.

            rows.append(existing_balloon)

    if not rows:

        rows.append(empty_payment_row())

    return rows

def build_payment_schedule_text(fields, payment_rows):

    """Create clean Note §2.2 wording from the existing PAYMENT_ROWS.

    Uses the actual installment amounts, dates and counts; balloon/payoff

    rows are excluded. Does not invent principal reductions or loan terms.

    """

    tiers = []

    for row in payment_rows:

        description = str(row.get("DESCRIPTION") or "").strip()

        if re.search(r"\b(balloon|payoff|maturity)\b", description, re.I):

            continue

        if not any(str(row.get(k) or "").strip()

                   for k in ("COUNT", "START", "AMOUNT", "RATE", "DESCRIPTION")):

            continue

        count_text = str(row.get("COUNT") or "").strip()

        if not count_text.isdigit() or int(count_text) < 1:

            raise ValueError("Each payment tier must have a positive COUNT.")

        count = int(count_text)

        amount = _decimal_amount(row.get("AMOUNT"))

        if amount is None or amount < 0:

            raise ValueError("Each payment tier must have a valid AMOUNT.")

        start = parse_date(row.get("START"))

        if start is None:

            raise ValueError("Each payment tier must have a valid START date.")

        words = num2words(count).title()

        installment_word = "installment" if count == 1 else "installments"

        tiers.append(

            f"{words} ({count}) consecutive monthly {installment_word} "

            f"of ${amount:,.2f} each, commencing on {start:%m/%d/%Y}"

        )

    if not tiers:

        return ""

    sentences = [f"Borrower shall make {tiers[0]}."]

    for tier in tiers[1:]:

        sentences.append(f"Thereafter, Borrower shall make {tier}.")

    return " ".join(sentences)

def resolve_template_path(template_name):
    """Find Tennessee templates in webapp or the project root (legacy spelling supported)."""
    if template_name in ("tennessee_full_set.docx", "tennesse_full_set.docx"):
        for directory in (BASE_DIR, BASE_DIR.parent):
            for name in ("tennessee_full_set.docx", "tennesse_full_set.docx"):
                candidate = directory / name
                if candidate.is_file():
                    return candidate
    # Same placement convention as the Tennessee package; exact names only.
    if template_name in ("texas_full_set.docx", "georgia_full_set.docx"):
        for directory in (BASE_DIR, BASE_DIR.parent):
            candidate = directory / template_name
            if candidate.is_file():
                return candidate
    return BASE_DIR / template_name


def render_state_template(template_path, context, state):
    """Render the state template; validate variable resolution and escape XML for TX/GA."""
    doc = DocxTemplate(str(template_path))
    if state in TX_GA_STATES:
        doc.render(context, jinja_env=Environment(undefined=StrictUndefined, autoescape=True), autoescape=True)
    else:
        doc.render(context)
    return doc


def safe_filename_part(value, fallback="file"):

    """Make user/template text safe to use in a Windows/macOS/Linux filename."""

    value = str(value or "").strip()

    value = re.sub(r'[<>:"/\\|?*]+', "_", value)

    value = re.sub(r"\s+", "_", value).strip(" ._")

    return value or fallback

def find_libreoffice_executable():

    """

    Find LibreOffice/soffice without hard-coding one operating system.

    You can also explicitly set:

        LIBREOFFICE_PATH=C:/Program Files/LibreOffice/program/soffice.exe

    """

    configured = os.environ.get("LIBREOFFICE_PATH", "").strip()

    candidates = []

    if configured:

        candidates.append(configured)

    # PATH-based installs (Linux/macOS/Windows).

    for command in ("soffice", "libreoffice"):

        found = shutil.which(command)

        if found:

            candidates.append(found)

    # Common direct install locations.

    candidates.extend([

        r"C:\Program Files\LibreOffice\program\soffice.exe",

        r"C:\Program Files (x86)\LibreOffice\program\soffice.exe",

        "/Applications/LibreOffice.app/Contents/MacOS/soffice",

        "/usr/bin/libreoffice",

        "/usr/bin/soffice",

        "/usr/local/bin/libreoffice",

        "/usr/local/bin/soffice",

    ])

    for candidate in candidates:

        if candidate and Path(candidate).exists():

            return str(Path(candidate))

    return None

def _remove_tree_with_retries(path, attempts=8, delay=0.25):

    """Best-effort Windows-friendly cleanup for temporary conversion folders."""

    path = Path(path)

    for _ in range(attempts):

        if not path.exists():

            return True

        try:

            shutil.rmtree(path)

            return True

        except (PermissionError, OSError):

            time.sleep(delay)

    return not path.exists()

def _cleanup_later(path, delay=2.0):

    """Retry cleanup in a daemon thread so a transient Word lock never breaks a download."""

    path = Path(path)

    def worker():

        time.sleep(delay)

        _remove_tree_with_retries(path, attempts=20, delay=0.5)

    thread = threading.Thread(target=worker, daemon=True)

    thread.start()

def convert_docx_to_pdf_with_word_windows(docx_path, pdf_path):

    """

    Convert DOCX -> PDF using an installed copy of Microsoft Word.

    Word sometimes keeps a file handle alive for a moment after COM says the

    document has closed. To keep that Windows lock away from the package's

    real DOCX file, Word opens a disposable scratch copy instead.

    """

    if os.name != "nt":

        raise RuntimeError("Microsoft Word COM conversion is only available on Windows.")

    powershell = (

        shutil.which("powershell.exe")

        or shutil.which("powershell")

        or shutil.which("pwsh.exe")

        or shutil.which("pwsh")

    )

    if not powershell:

        raise RuntimeError("PowerShell was not found on this Windows machine.")

    source_docx = Path(docx_path).resolve()

    pdf_path = Path(pdf_path).resolve()

    # IMPORTANT: Word opens a copy, not the DOCX that is going into the ZIP.

    # If WINWORD.exe hangs onto the file briefly, only this disposable scratch

    # copy is locked, so ZIP creation and cleanup of the real package can finish.

    scratch_dir = Path(tempfile.mkdtemp(prefix="zapdocs_word_"))

    scratch_docx = scratch_dir / source_docx.name

    shutil.copy2(source_docx, scratch_docx)

    env = os.environ.copy()

    env["ZAPDOCS_DOCX_PATH"] = str(scratch_docx)

    env["ZAPDOCS_PDF_PATH"] = str(pdf_path)

    script = """

$ErrorActionPreference = "Stop"

$word = $null

$doc = $null

try {

    $docxPath = $env:ZAPDOCS_DOCX_PATH

    $pdfPath = $env:ZAPDOCS_PDF_PATH

    $word = New-Object -ComObject Word.Application

    $word.Visible = $false

    $word.DisplayAlerts = 0

    # Open the disposable scratch copy read-only.

    $doc = $word.Documents.Open($docxPath, $false, $true)

    $doc.ExportAsFixedFormat($pdfPath, 17)

}

finally {

    if ($doc -ne $null) {

        try { $doc.Close([ref]0) } catch {}

        try { [System.Runtime.InteropServices.Marshal]::FinalReleaseComObject($doc) | Out-Null } catch {}

        $doc = $null

    }

    if ($word -ne $null) {

        try { $word.Quit() } catch {}

        try { [System.Runtime.InteropServices.Marshal]::FinalReleaseComObject($word) | Out-Null } catch {}

        $word = $null

    }

    [GC]::Collect()

    [GC]::WaitForPendingFinalizers()

    [GC]::Collect()

    [GC]::WaitForPendingFinalizers()

}

"""

    try:

        result = subprocess.run(

            [powershell, "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", script],

            capture_output=True,

            text=True,

            timeout=120,

            check=False,

            env=env,

        )

        if result.returncode != 0:

            message = result.stderr.strip() or result.stdout.strip()

            raise RuntimeError(message or f"Microsoft Word returned exit code {result.returncode}.")

        if not pdf_path.exists():

            raise RuntimeError("Microsoft Word finished without creating the PDF.")

        return pdf_path

    finally:

        # A transient WINWORD file lock should never turn a successful package

        # generation into a 500 error. Try now, then retry in the background.

        if not _remove_tree_with_retries(scratch_dir):

            _cleanup_later(scratch_dir)

def convert_docx_to_pdf(docx_path, output_dir):

    """

    Convert the rendered DOCX to PDF while preserving the Word layout.

    Converter order:

      1. LibreOffice headless -- best for Linux/hosted servers.

      2. Microsoft Word through PowerShell/COM -- easiest for local Windows.

      3. docx2pdf -- optional final fallback when installed.

    A real document renderer is required. docxtpl/python-docx can create DOCX

    files, but they do not contain a PDF rendering engine.

    """

    docx_path = Path(docx_path)

    output_dir = Path(output_dir)

    output_dir.mkdir(parents=True, exist_ok=True)

    expected_pdf = output_dir / f"{docx_path.stem}.pdf"

    errors = []

    libreoffice = find_libreoffice_executable()

    if libreoffice:

        profile_dir = output_dir / f".lo_profile_{uuid.uuid4().hex}"

        profile_dir.mkdir(parents=True, exist_ok=True)

        profile_uri = profile_dir.resolve().as_uri()

        command = [

            libreoffice,

            "--headless",

            "--nologo",

            "--nodefault",

            "--nofirststartwizard",

            "--nolockcheck",

            f"-env:UserInstallation={profile_uri}",

            "--convert-to",

            "pdf",

            "--outdir",

            str(output_dir),

            str(docx_path),

        ]

        try:

            if expected_pdf.exists():

                expected_pdf.unlink()

            result = subprocess.run(

                command,

                capture_output=True,

                text=True,

                timeout=120,

                check=False,

            )

            if result.returncode == 0 and expected_pdf.exists():

                return expected_pdf

            errors.append(

                "LibreOffice: "

                + (

                    result.stderr.strip()

                    or result.stdout.strip()

                    or f"exited with code {result.returncode}."

                )

            )

        except Exception as exc:

            errors.append(f"LibreOffice: {exc}")

        finally:

            shutil.rmtree(profile_dir, ignore_errors=True)

    else:

        errors.append("LibreOffice: not installed/found.")

    if os.name == "nt":

        try:

            if expected_pdf.exists():

                expected_pdf.unlink()

            pdf = convert_docx_to_pdf_with_word_windows(docx_path, expected_pdf)

            if pdf.exists():

                return pdf

        except Exception as exc:

            errors.append(f"Microsoft Word: {exc}")

    else:

        errors.append("Microsoft Word: Windows COM conversion is unavailable on this OS.")

    try:

        from docx2pdf import convert as word_convert

    except ImportError:

        word_convert = None

    if word_convert is not None:

        try:

            if expected_pdf.exists():

                expected_pdf.unlink()

            word_convert(str(docx_path), str(expected_pdf))

            if expected_pdf.exists():

                return expected_pdf

            errors.append("docx2pdf: finished without creating the PDF.")

        except Exception as exc:

            errors.append(f"docx2pdf: {exc}")

    else:

        errors.append("docx2pdf: Python package is not installed.")

    raise RuntimeError(

        "No DOCX-to-PDF renderer is available. "

        "If this backend is running on your Windows PC, install Microsoft Word "

        "and this code will use it directly. If this backend is hosted on Linux, "

        "install LibreOffice on the server/container. Details: "

        + " | ".join(errors)

    )

def _decimal_amount(raw, default=None):

    try:

        return Decimal(str(raw or "").replace("$", "").replace(",", "").replace("%", "").strip())

    except (InvalidOperation, ValueError):

        return default

def payment_structure_for(fields):

    """Old loans with prepayment data keep their existing prepaid clause."""

    value = str(fields.get("PAYMENT_STRUCTURE") or "").lower().strip().replace("-", "_")

    aliases = {"prepaid_interest": "prepaid", "negative_amortization": "neg_am",

               "deferred_interest": "neg_am", "standard": "interest_only"}

    value = aliases.get(value, value)

    if not value:

        value = "prepaid" if any(str(fields.get(k) or "").strip() for k in

              ("PREPAID_NUMBER_MONTHS", "PREPAID_PAYMENTS", "FIRST_PREPAID")) else "interest_only"

    if value not in ("interest_only", "prepaid", "neg_am"):

        raise ValueError("PAYMENT_STRUCTURE must be interest_only, prepaid, or neg_am")

    return value

def deferred_interest_for(fields):

    """For reduced-payment periods, accrue unpaid simple monthly interest separately.

    No unpaid interest is added to principal. Uses the Note's annual rate and

    the explicit payment rows (COUNT, AMOUNT), excluding any balloon row.

    An entered DEFERRED_INTEREST overrides this estimate for unusual loan terms.

    """

    explicit = _decimal_amount(fields.get("DEFERRED_INTEREST"))

    if explicit is not None:

        if explicit < 0:

            raise ValueError("Deferred interest cannot be negative")

        return explicit.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

    principal = _decimal_amount(fields.get("LOAN_AMOUNT"))

    rate = _decimal_amount(fields.get("INTEREST_RATE"))

    if principal is None or rate is None:

        return Decimal("0.00")

    monthly_interest = (principal * rate / Decimal("1200")).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

    deferred = Decimal("0")

    for row in clean_payment_rows(fields.get("PAYMENT_ROWS")):

        try:

            count = int(str(row.get("COUNT") or "").strip())

        except ValueError:

            continue

        amount = _decimal_amount(row.get("AMOUNT"))

        description = str(row.get("DESCRIPTION") or "").lower()

        if amount is None or count < 1 or "balloon" in description or "payoff" in description:

            continue

        deferred += max(Decimal("0"), monthly_interest - amount) * count

    return deferred.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

def build_agreement_loan_terms(fields, note_rows):

    """Keep California procure-lender agreement synchronized with Note schedule.

    Uses the exact rendered Note tiers rather than recalculating independently.

    The stated balloon is never assumed to include/exclude deferred interest.

    """

    if str(fields.get("STATE") or "").upper() != "CA":

        return ""

    principal = _decimal_amount(fields.get("LOAN_AMOUNT"))

    balloon = _decimal_amount(fields.get("BALLOON_PAYMENT"))

    maturity = parse_date(fields.get("MATURITY_DATE"))

    if principal is None or principal <= 0 or balloon is None or maturity is None:

        raise ValueError("California agreement requires loan amount, balloon and maturity date.")

    lines = [

        f"A loan in the principal amount of ${principal:,.2f}, bearing interest "

        "and payable according to the following payment schedule:"

    ]

    next_payment = 1

    for row in note_rows:

        desc = str(row.get("DESCRIPTION") or "")

        if re.search(r"\b(balloon|payoff|maturity)\b", desc, re.I):

            continue

        count_raw = str(row.get("COUNT") or "").strip()

        try:

            count = int(count_raw)

        except ValueError:

            raise ValueError("Each California Note payment tier needs a valid payment count.")

        if count <= 0:

            raise ValueError("Each California Note payment tier must have a positive count.")

        amount = _decimal_amount(row.get("AMOUNT"))

        rate = _decimal_amount(row.get("RATE"))

        start = parse_date(row.get("START"))

        if amount is None or rate is None or start is None:

            raise ValueError("Each California Note payment tier needs amount, rate and start date.")

        ending = next_payment + count - 1

        payment_label = (f"Payment {next_payment}" if count == 1

                         else f"Payments {next_payment}-{ending}")

        lines.append(

            f"{payment_label}: {count} monthly payment(s) of ${amount:,.2f} each, "

            f"at an annual rate of {rate:g}%, beginning {start:%m/%d/%Y}."

        )

        next_payment = ending + 1

    if next_payment == 1:

        raise ValueError("California Note payment schedule contains no installment tiers.")

    lines.append(

        f"The loan matures on {maturity:%m/%d/%Y}, at which time the stated "

        f"balloon payment is ${balloon:,.2f}, subject to the terms of the Promissory Note."

    )

    if payment_structure_for(fields) == "neg_am":

        deferred = deferred_interest_for(fields)

        if deferred > 0:

            lines.append(

                f"The Note also provides for ${deferred:,.2f} of deferred interest. "

                "Whether this amount is included in the stated balloon or payable "

                "in addition must be reconciled under the Promissory Note before execution."

            )

    return "\n\n".join(lines)

def validate_tennessee(fields):
    if str(fields.get("STATE") or "").strip().upper() != "TN":
        return
    required = ("LOAN_NUMBER", "LOAN_AMOUNT", "INTEREST_RATE", "MONTHLY_PAYMENT",
                "BALLOON_PAYMENT", "LOAN_TERM", "NOTE_DATE", "FIRST_PAYMENT",
                "MATURITY_DATE", "PROPERTY_ADDRESS", "PROPERTY_CITY", "PROPERTY_ZIP",
                "COUNTY", "APN", "VESTING", "MAILING_ADDRESS", "LENDER", "LENDER_ADDRESS",
                "TRUSTEE", "TRUSTEE_ADDRESS", "SIGNATURE_FOOTER", "DEFAULT_RATE",
                "COMMISSION", "BROKERAGE_ADDRESS", "BROKERAGE_CITYSTATEZIP")
    missing = [k for k in required if not str(fields.get(k, "") or "").strip()]
    if not (fields.get("BROKERAGE_NAME") or fields.get("BROKERAGE")):
        missing.append("BROKERAGE_NAME")
    if missing:
        raise ValueError("Tennessee requires: " + ", ".join(missing))
    if str(fields.get("PROPERTY_STATE") or "").strip().upper() not in ("TN", "TENNESSEE"):
        raise ValueError("Tennessee package requires a Tennessee property.")
    if payment_structure_for(fields) not in ("interest_only", "prepaid"):
        raise ValueError("The Tennessee template supports fixed interest-only or prepaid interest, not deferred interest or variable tiers.")
    principal = _decimal_amount(fields.get("LOAN_AMOUNT"))
    rate = _decimal_amount(fields.get("INTEREST_RATE"))
    payment = _decimal_amount(fields.get("MONTHLY_PAYMENT"))
    balloon = _decimal_amount(fields.get("BALLOON_PAYMENT"))
    if principal is None or principal <= 0 or rate is None or not 0 <= rate <= 100:
        raise ValueError("Enter valid Tennessee principal and rate.")
    expected = (principal * rate * Decimal(30) / Decimal(36500)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    if payment != expected or balloon != principal:
        raise ValueError(f"Tennessee requires a 30/365 monthly payment of {expected:,.2f} and a principal-only balloon field; accrued interest is separate.")
    for row in clean_payment_rows(fields.get("PAYMENT_ROWS")):
        if not any(row.values()):
            continue
        if (re.search(r"balloon|payoff|maturity", row["DESCRIPTION"], re.I)
                or (row["RATE"] and _decimal_amount(row["RATE"]) != rate)
                or (row["AMOUNT"] and _decimal_amount(row["AMOUNT"]) != expected)):
            raise ValueError("Tennessee template does not support custom payment tiers or balloon rows.")
    dates = [parse_date(fields.get(k)) for k in ("NOTE_DATE", "FIRST_PAYMENT", "MATURITY_DATE")]
    if not all(dates) or not dates[0] <= dates[1] < dates[2]:
        raise ValueError("Enter valid, chronological Tennessee loan dates.")
    if payment_structure_for(fields) == "prepaid":
        months = str(fields.get("PREPAID_NUMBER_MONTHS") or "").strip()
        if (not months.isdigit() or int(months) < 1
                or _decimal_amount(fields.get("PREPAID_PAYMENTS")) != expected * int(months)
                or not fields.get("FIRST_PREPAID_MONTH") or not fields.get("LAST_PREPAID_MONTH")):
            raise ValueError("Complete Tennessee prepaid months, dates and total at the fixed monthly payment.")


def validate_tx_ga_loan(fields):
    """Validate required inputs for the TX/GA templates."""
    state = document_state(fields.get("STATE"))
    if state not in TX_GA_STATES:
        return
    name = TX_GA_STATES[state]
    required = (
        "LOAN_NUMBER", "LOAN_AMOUNT", "INTEREST_RATE", "MONTHLY_PAYMENT",
        "BALLOON_PAYMENT", "LOAN_TERM", "NOTE_DATE", "FIRST_PAYMENT", "MATURITY_DATE",
        "PROPERTY_ADDRESS", "PROPERTY_CITY", "PROPERTY_STATE", "PROPERTY_ZIP", "COUNTY",
        "VENUE_COUNTY", "APN", "LEGAL_DESCRIPTION", "VESTING", "MAILING_ADDRESS",
        "BORROWER_1", "SIGNATURE_FOOTER", "SIGNATURE_TITLE", "LENDER", "LENDER_NAME",
        "LENDER_ADDRESS", "DEFAULT_RATE", "COMMISSION",
        "BROKERAGE_ADDRESS", "BROKERAGE_CITYSTATEZIP", "LOAN_POSITION",
    )
    if state == "TX":
        required += ("TRUSTEE", "TRUSTEE_ADDRESS")
    missing = [k for k in required if not str(fields.get(k, "") or "").strip()]
    if not (fields.get("BROKERAGE_NAME") or fields.get("BROKERAGE")):
        missing.append("BROKERAGE_NAME")
    if fields.get("BORROWER_2") or fields.get("SIGNATURE_FOOTER_2") or fields.get("SIGNATURE_TITLE_2"):
        missing += [k for k in ("BORROWER_2", "SIGNATURE_FOOTER_2", "SIGNATURE_TITLE_2")
                    if not str(fields.get(k, "") or "").strip()]
    if missing:
        raise ValueError(f"{name} package requires: " + ", ".join(missing))
    if fields.get("REVIEW_BUSINESS_PURPOSE") != "yes":
        raise ValueError("Select Business purpose in Loan Details. This template does not support consumer-purpose loans.")
    if fields.get("REVIEW_NON_OWNER_OCCUPIED") != "yes":
        raise ValueError("Select Non-owner-occupied under Property. This template does not support owner-occupied loans.")
    if state == "TX" and fields.get("REVIEW_TX_NON_HOMESTEAD") != "yes":
        raise ValueError("Select Nonhomestead under Property after verifying the property's status. This template does not support homestead loans.")
    if document_state(fields.get("PROPERTY_STATE")) != state:
        raise ValueError(f"{name} package requires a matching property state.")
    if str(fields.get("LOAN_POSITION")).strip().lower() not in ("1", "1st", "first", "first lien", "1st lien"):
        raise ValueError("The TX/GA templates support first-lien loans only.")
    description = fields["LEGAL_DESCRIPTION"]
    if (not isinstance(description, str) or len(description) > 30000
            or description.strip().casefold() in {
                str(fields.get("PROPERTY_ADDRESS") or "").strip().casefold(),
                str(fields.get("APN") or "").strip().casefold(), "tbd", "n/a"
            }):
        raise ValueError("Enter a separate legal description for Exhibit A (not the street address or APN; maximum 30,000 characters).")

    structure = payment_structure_for(fields)
    if structure not in ("interest_only", "prepaid"):
        raise ValueError(f"{name} package supports fixed interest-only or prepaid interest only; deferred interest requires further review.")
    if any(str(fields.get(k) or "").strip() for k in ("PREPAYMENT_PENALTY", "PREPAYMENT_PREMIUM")):
        raise ValueError("The TX/GA templates do not include a prepayment premium. Clear any carried-over penalty fields.")
    deferred = str(fields.get("DEFERRED_INTEREST") or "").strip()
    if deferred and _decimal_amount(deferred) != Decimal(0):
        raise ValueError("Deferred interest is not supported by the TX/GA workflow.")

    def amount(key):
        value = _decimal_amount(fields.get(key))
        if value is None or not value.is_finite():
            raise ValueError(f"Enter a valid numeric value for {key}.")
        return value

    principal, rate = amount("LOAN_AMOUNT"), amount("INTEREST_RATE")
    default_rate, commission = amount("DEFAULT_RATE"), amount("COMMISSION")
    if not (Decimal("0") < principal <= Decimal("1000000000000")
            and principal == principal.quantize(Decimal("0.01"))
            and 0 <= rate <= 100 and 0 <= default_rate <= 100
            and 0 <= commission <= principal and commission == commission.quantize(Decimal("0.01"))):
        raise ValueError("Enter valid loan principal, rates and commission. Numeric checks do not establish a lawful rate.")
    # The payment and balloon amounts are user-entered document fields.
    # A difference from the preview's 30/365 estimate is not a generation error.
    # Payment tiers are preview data; the current TX/GA templates do not print
    # them, so tier rates/amounts must not prevent draft document rendering.
    if amount("MONTHLY_PAYMENT") < 0 or amount("BALLOON_PAYMENT") < 0:
        raise ValueError("Enter nonnegative monthly and balloon payment amounts.")
    dates = [parse_date(fields.get(k)) for k in ("NOTE_DATE", "FIRST_PAYMENT", "MATURITY_DATE")]
    if not all(dates) or not dates[0] <= dates[1] < dates[2]:
        raise ValueError(f"Enter valid chronological {name} loan dates.")
    if structure == "prepaid":
        months = str(fields.get("PREPAID_NUMBER_MONTHS") or "").strip()
        if (not months.isdigit() or len(months) > 3 or not 1 <= int(months) <= 600
                or amount("PREPAID_PAYMENTS") < 0
                or not fields.get("FIRST_PREPAID_MONTH") or not fields.get("LAST_PREPAID_MONTH")):
            raise ValueError(f"Complete {name} prepaid months, dates and total.")
    # No assumption that these technical checks establish legal compliance.


def validate_document_fields(fields):
    validate_tennessee(fields)
    validate_tx_ga_loan(fields)


def build_context(fields):

    context = {}

    for name in ALL_FIELDS:

        raw = str(fields.get(name, "") or "").strip()

        if name in CURRENCY_FIELDS and raw:

            try:

                raw = "{:,.2f}".format(float(raw.replace(",", "")))

            except ValueError:

                pass

        context[name] = raw

    try:

        context["SPELLED_LOAN_AMOUNT"] = spell_dollars(

            str(fields.get("LOAN_AMOUNT", "0")).replace(",", "")

        )

    except (ValueError, TypeError):

        context["SPELLED_LOAN_AMOUNT"] = ""

    # The Deed of Trust dateline ("made this {{NOTE_DAY}} day of

    # {{NOTE_MONTH}} {{NOTE_YEAR}}") is always driven off the note date.

    note_dt = parse_date(fields.get("NOTE_DATE"))

    if note_dt:

        context["MONTH"] = note_dt.strftime("%B")

        context["YEAR"] = note_dt.strftime("%Y")

        context["DATE"] = note_dt.strftime("%Y")

        # Used by the CA Deed of Trust: "made this 13th day of August 2026"

        context["NOTE_DAY"] = ordinal(note_dt.day)

        context["NOTE_MONTH"] = note_dt.strftime("%B")

        context["NOTE_YEAR"] = note_dt.strftime("%Y")

        # Normalize however it was typed, so the note, the deed, and the rest

        # of the package all print the date the same way.

        context["NOTE_DATE"] = long_date(note_dt)

    else:

        context["MONTH"] = ""

        context["YEAR"] = ""

        context["DATE"] = ""

        context["NOTE_DAY"] = ""

        context["NOTE_MONTH"] = ""

        context["NOTE_YEAR"] = ""

    # Payments table (Note, Section 3)

    payment_rows = build_payment_rows(fields)

    context["PAYMENT_ROWS"] = payment_rows

    context["PAYMENT_SCHEDULE_TEXT"] = build_payment_schedule_text(fields, payment_rows)

    context["AGREEMENT_LOAN_TERMS"] = build_agreement_loan_terms(fields, payment_rows)

    # Brokerage applies to both Florida and California documents.

    # Backwards compatibility: older loans may use BROKERAGE instead of BROKERAGE_NAME.

    brokerage_name = context.get("BROKERAGE_NAME") or context.get("BROKERAGE", "")

    context["BROKERAGE_NAME"] = brokerage_name

    context["BROKERAGE"] = context.get("BROKERAGE") or brokerage_name

    # Single broker representative value for document body and Word footers.

    broker_rep = context.get("BROKERAGE_REP") or context.get("BROKER_REPRESENTATIVE") or ""

    context["BROKERAGE_REP"] = broker_rep

    context["BROKER_REPRESENTATIVE"] = broker_rep

    # Keep NMLS for both states. DRE applies only to California, but do not

    # delete the saved DRE value when someone toggles states in the editor.

    context["NMLS"] = context.get("NMLS", "")

    context["DRE"] = context.get("DRE", "")

    # Compatibility with latest Florida templates.

    context["DOCUMENT_DATE"] = context.get("NOTE_DATE", "")

    context["VENUE_COUNTY"] = context.get("COUNTY", "")

    context["BORROWER_NAME"] = context.get("BORROWER_1") or context.get("VESTING", "")

    context["LENDER_ENTITY_DESCRIPTION"] = str(fields.get("LENDER_ENTITY_DESCRIPTION") or "").strip()

    structure = payment_structure_for(fields)

    context["PAYMENT_STRUCTURE"] = structure

    context["IS_PREPAID"] = structure == "prepaid"

    context["IS_NEG_AM"] = structure == "neg_am"

    context["IS_INTEREST_ONLY"] = structure == "interest_only"

    context["DEFERRED_INTEREST"] = (

        f"{deferred_interest_for(fields):,.2f}" if structure == "neg_am" else "0.00"

    )

    # The scheduled principal is unchanged for all three interest-only modes.

    context["BALLOON_PRINCIPAL"] = context.get("LOAN_AMOUNT", "")

    # BALLOON_PAYMENT is deliberately user-entered, never silently recalculated.

    # Handy for body text that references the schedule as a whole.

    total = 0

    for row in payment_rows:

        try:

            total += int(str(row["COUNT"]).strip())

        except (ValueError, TypeError):

            total = 0

            break

    context["TOTAL_PAYMENTS"] = str(total) if total else ""

    # The Deed of Trust footer uses LOAN_NAME where other docs use LOAN_NUMBER

    context["LOAN_NAME"] = context.get("LOAN_NUMBER", "")

    # The CA Boiler package uses FIRST_PAYMENT_DATE where other docs use FIRST_PAYMENT

    context["FIRST_PAYMENT_DATE"] = (context.get("FIRST_PAYMENT_DATE")

        or context.get("FIRST_PAYMENT_DUE") or context.get("FIRST_PAYMENT", ""))

    # The CA Note's payments table has {{MONTLY_PAYMENT}} misspelled in the

    # template. Alias it so that cell fills in without having to retype the

    # tag in Word. Fix the template when convenient and this can go away.

    context["MONTLY_PAYMENT"] = context.get("MONTHLY_PAYMENT", "")

    # New CA Note fields. Prefer explicit values; preserve existing saved loan defaults.

    context["FIRST_PAYMENT_DATE"] = (context.get("FIRST_PAYMENT_DATE")

        or context.get("FIRST_PAYMENT_DUE") or context.get("FIRST_PAYMENT", ""))

    context["FIRST_PREPAID"] = (context.get("FIRST_PREPAID")

        or context.get("FIRST_PREPAID_MONTH", ""))

    context["LAST_PREPAID"] = (context.get("LAST_PREPAID")

        or context.get("LAST_PREPAID_MONTH", ""))

    context["PREPAYMENT_PENALTY"] = (context.get("PREPAYMENT_PENALTY")

        or context.get("PREPAYMENT_PREMIUM", ""))

    # Deed of Trust new brokerage/trustee address placeholders are direct fields.

    # The CA Servicing Agreement uses SERVICING_DATE for its dateline; fall back

    # to NOTE_DATE if it wasn't entered separately, so existing loans still render.

    if not context.get("SERVICING_DATE"):

        context["SERVICING_DATE"] = context.get("NOTE_DATE", "")

    # Only expose/populate the second signature block when a second borrower exists.

    # In the Word templates, wrap the entire second signature block in:

    #

    #   {%p if HAS_SECOND_BORROWER %}

    #   By: ______________________________

    #   {{SIGNATURE_FOOTER_2}}

    #   {{SIGNATURE_TITLE_2}}

    #   {%p endif %}

    #

    # Put each {%p ... %} tag on its own paragraph in Word.

    has_second_borrower = bool(

        str(fields.get("SIGNATURE_FOOTER_2", "") or "").strip()

        or str(fields.get("BORROWER_2", "") or "").strip()

    )

    context["HAS_SECOND_BORROWER"] = has_second_borrower

    if not has_second_borrower:

        context["BORROWER_2"] = ""

        context["SIGNATURE_FOOTER_2"] = ""

        context["SIGNATURE_TITLE_2"] = ""

    if str(fields.get("STATE") or "").strip().upper() == "TN":
        context["PROPERTY_STATE"] = "Tennessee"
        for key in CURRENCY_FIELDS:
            if fields.get(key) not in (None, ""):
                value = _decimal_amount(fields[key])
                if value is not None:
                    context[key] = f"{value:,.2f}"
        for key in ("INTEREST_RATE", "DEFAULT_RATE"):
            context[key] = context[key].rstrip("% ")
    state = document_state(fields.get("STATE"))
    if state in TX_GA_STATES:
        context["STATE"] = state
        context["PROPERTY_STATE"] = TX_GA_STATES[state]
        context["VENUE_COUNTY"] = str(fields.get("VENUE_COUNTY") or "").strip()
        # Preserve multi-line Exhibit A text. The strict renderer escapes XML.
        context["LEGAL_DESCRIPTION"] = str(fields.get("LEGAL_DESCRIPTION") or "").strip()
        for key in CURRENCY_FIELDS:
            if fields.get(key) not in (None, ""):
                value = _decimal_amount(fields[key])
                if value is not None and value.is_finite():
                    context[key] = f"{value:,.2f}"
        principal = _decimal_amount(fields.get("LOAN_AMOUNT"))
        if principal is not None and principal.is_finite():
            whole = int(principal)
            cents = int((principal - whole) * 100)
            words = re.sub(r"\band\b", "", num2words(whole, to="cardinal"))
            words = re.sub(r"\s+", " ", words).strip().title()
            context["SPELLED_LOAN_AMOUNT"] = f"{words} and {cents:02d}/100 Dollars"
        for key in ("INTEREST_RATE", "DEFAULT_RATE"):
            value = _decimal_amount(fields.get(key))
            if value is not None and value.is_finite():
                context[key] = format(value, "f")
        if state == "GA":
            # No deed trustee on the Georgia form. Saved profile data is not merged.
            context["TRUSTEE"] = context["TRUSTEE_ADDRESS"] = ""
    return context

# =====================

# KEY PROVISIONS SUMMARY (one-page cover sheet — FL and CA)

#

# Unlike the rest of the package, this document is NOT built from a .docx

# template — it's built directly with python-docx. That means it works for

# both states out of the box, with no template file to design/maintain, and

# any new field just needs a row added to key_provisions_rows() below.

# =====================

def _kp_property_line(fields):

    """'107 Sandal Lane #2' + 'Palm Beach Shores' + 'Florida' + '33404'

    -> '107 Sandal Lane #2, Palm Beach Shores, Florida 33404'"""

    address = str(fields.get("PROPERTY_ADDRESS", "") or "").strip()

    city = str(fields.get("PROPERTY_CITY", "") or "").strip()

    state_name = str(fields.get("PROPERTY_STATE", "") or "").strip()

    zip_code = str(fields.get("PROPERTY_ZIP", "") or "").strip()

    state_zip = " ".join(p for p in [state_name, zip_code] if p)

    city_state_zip = ", ".join(p for p in [city, state_zip] if p)

    return ", ".join(p for p in [address, city_state_zip] if p)

def _kp_borrower_line(fields):

    names = [

        str(fields.get("BORROWER_1", "") or "").strip(),

        str(fields.get("BORROWER_2", "") or "").strip(),

    ]

    return "; ".join(n for n in names if n)

def _kp_lender_line(fields):

    name = str(fields.get("LENDER_NAME", "") or "").strip()

    return name or str(fields.get("LENDER", "") or "").strip()

def _kp_payments_line(fields):

    """'360' -> '360 months amortized over 360 months'"""

    n = str(fields.get("NUMBER_OF_PAYMENTS", "") or "").strip()

    if not n:

        return ""

    return f"{n} scheduled payments (interest only)"

def key_provisions_rows(fields, context, state):

    """Label/value pairs for the summary table. Same core set for FL and CA,

    plus a couple of CA-specific rows (Trustee, LTV) appended when present."""

    rows = [

        ("Document Date:", context.get("NOTE_DATE", "")),

        ("Loan Number:", context.get("LOAN_NUMBER", "")),

        ("Property:", _kp_property_line(fields)),

        ("Borrower(s):", _kp_borrower_line(fields)),

        ("Lender:", _kp_lender_line(fields)),

        ("Guarantor(s):", str(fields.get("GUARANTOR", "") or "").strip()),

        ("Guarantor Recourse:", str(fields.get("GUARANTOR_RECOURSE", "") or "").strip()),

        ("Loan Amount:", money(fields.get("LOAN_AMOUNT", ""))),

        ("Interest Rate:", percent(fields.get("INTEREST_RATE", ""))),

        ("Number of Scheduled Payments:", _kp_payments_line(fields)),

        ("Interest-Only Monthly Payment Amount:", money(fields.get("MONTHLY_PAYMENT", ""))),

        ("Payment Structure:", payment_structure_for(fields).replace("_", " ").title()),

        ("Deferred Interest (if applicable):", money(context.get("DEFERRED_INTEREST", "")) if context.get("IS_NEG_AM") else ""),

        ("Impounds:", str(fields.get("IMPOUNDS", "") or "").strip()),

        ("Maturity Date:", context.get("MATURITY_DATE", "")),

        ("Prepayment Premium:", str(fields.get("PREPAYMENT_PREMIUM", "") or "").strip()),

    ]

    if state == "CA":

        trustee = str(fields.get("TRUSTEE", "") or "").strip()

        if trustee:

            rows.append(("Trustee:", trustee))

        ltv = str(fields.get("LTV", "") or "").strip()

        if ltv:

            rows.append(("Loan-to-Value (LTV):", percent(ltv)))

    return rows

def _set_cell_border(cell, size=4, color="000000"):

    """python-docx has no built-in API for cell borders — this writes the

    raw <w:tcBorders> XML so the table renders with visible ruled lines,

    matching the source layout."""

    tc = cell._tc

    tcPr = tc.get_or_add_tcPr()

    tcBorders = tcPr.find(qn("w:tcBorders"))

    if tcBorders is None:

        tcBorders = OxmlElement("w:tcBorders")

        tcPr.append(tcBorders)

    for edge in ("top", "bottom", "left", "right"):

        tag = f"w:{edge}"

        element = tcBorders.find(qn(tag))

        if element is None:

            element = OxmlElement(tag)

            tcBorders.append(element)

        element.set(qn("w:val"), "single")

        element.set(qn("w:sz"), str(size))

        element.set(qn("w:space"), "0")

        element.set(qn("w:color"), color)

def build_key_provisions_docx(fields, context, state):

    """Build the Key Provisions Summary as a python-docx Document (US Letter,

    centered bold title, two-column ruled table — label / value)."""

    doc = PyDocxDocument()

    section = doc.sections[0]

    section.page_width = Inches(8.5)

    section.page_height = Inches(11)

    section.left_margin = Inches(1)

    section.right_margin = Inches(1)

    section.top_margin = Inches(1)

    section.bottom_margin = Inches(1)

    title_paragraph = doc.add_paragraph()

    title_paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER

    title_run = title_paragraph.add_run("KEY PROVISIONS SUMMARY")

    title_run.bold = True

    title_run.font.size = Pt(13)

    rows = key_provisions_rows(fields, context, state)

    label_width = Inches(2.6)

    value_width = Inches(3.9)

    table = doc.add_table(rows=len(rows), cols=2)

    table.autofit = False

    for i, (label, value) in enumerate(rows):

        label_cell = table.cell(i, 0)

        value_cell = table.cell(i, 1)

        label_cell.width = label_width

        value_cell.width = value_width

        label_cell.paragraphs[0].add_run(label)

        value_cell.paragraphs[0].add_run(value or "")

        for cell in (label_cell, value_cell):

            _set_cell_border(cell)

            for paragraph in cell.paragraphs:

                for run in paragraph.runs:

                    run.font.size = Pt(10.5)

    return doc

# =====================

# API: LOANS (list / create / read / update / delete)

# =====================

def build_ca_combined_docx(rendered_documents, destination):

    """Combine already-rendered CA DOCX files, preserving Word formatting.

    Each section starts on a separate page. The individual documents remain

    available in the ZIP. A missing section fails rather than silently creating

    an incomplete closing package.

    """

    missing = [label for label in CA_COMBINED_DOCUMENT_ORDER

               if label not in rendered_documents]

    if missing:

        raise RuntimeError(

            "Cannot build combined California package; missing sections: "

            + ", ".join(missing)

        )

    first = PyDocxDocument(str(rendered_documents[CA_COMBINED_DOCUMENT_ORDER[0]]))

    composer = Composer(first)

    for label in CA_COMBINED_DOCUMENT_ORDER[1:]:

        # A page break is inserted before each following section.

        first.add_page_break()

        composer.append(PyDocxDocument(str(rendered_documents[label])))

    composer.save(str(destination))

    return destination

# The loan list returns only the small subset used by the dashboard/portfolio.
# Keep sensitive document fields (tax IDs, legal descriptions, signatures,
# addresses other than the property, etc.) out of this bulk response.
PORTFOLIO_FIELD_KEYS = (
    "LOAN_NUMBER", "BORROWER_1", "BORROWER_2", "VESTING",
    "PROPERTY_ADDRESS", "PROPERTY_CITY", "PROPERTY_STATE", "STATE",
    "MATURITY_DATE", "LOAN_AMOUNT", "INTEREST_RATE", "LOAN_POSITION",
    "PROPERTY_TYPE", "LENDER_NAME", "LENDER", "REVIEW_SAMPLE_CONFIRMED",
)


def portfolio_summary(record):
    fields = record.get("fields")
    if not isinstance(fields, dict):
        fields = {}
    return {
        "id": record["id"], "label": record.get("label") or "",
        "fields": {key: fields.get(key) if fields.get(key) is not None else "" for key in PORTFOLIO_FIELD_KEYS},
    }


def read_portfolio_records(access, uid):
    """Keep package access scoped to the existing authorized-ID RPC."""
    if access.get("access_type") == "package":
        allowed = retry_read(
            lambda: _db.rpc("list_package_loans", {
                "p_user_id": uid, "p_mode": access["mode"],
            }).execute().data,
            stage="Package portfolio access",
        ) or []
        if not isinstance(allowed, list):
            raise ValueError("Invalid package portfolio response.")
        # Fetch fields in small, bounded batches. The id filter is derived
        # exclusively from the existing entitlement RPC, not the client.
        ids = list(dict.fromkeys(str(row["id"]) for row in allowed))
        by_id = {}
        for offset in range(0, len(ids), 100):
            batch_ids = ids[offset:offset + 100]
            rows = retry_read(
                lambda: (_db.table("loans").select("id,label,fields")
                         .eq("user_id", uid).in_("id", batch_ids).execute().data),
                stage="Package loan summaries",
            ) or []
            permitted = set(batch_ids)
            by_id.update({str(row["id"]): row for row in rows if str(row["id"]) in permitted})
        return [by_id[loan_id] for loan_id in ids if loan_id in by_id]

    # Most portfolios fit in one query. Paginate larger ones deterministically
    # rather than starting a browser request for every individual loan.
    records = []
    offset, page_size = 0, 200
    while True:
        rows = retry_read(
            lambda: (_db.table("loans").select("id,label,fields")
                     .eq("user_id", uid).order("created_at", desc=False)
                     .order("id", desc=False)
                     .range(offset, offset + page_size - 1).execute().data),
            stage="Loan portfolio summaries",
        ) or []
        if not isinstance(rows, list):
            raise ValueError("Invalid loan portfolio response.")
        records.extend(rows)
        if len(rows) < page_size:
            break
        offset += page_size
    return records


@app.route("/api/loans", methods=["GET"])
@require_workspace_access
def list_loans():
    try:
        records = read_portfolio_records(g.billing_access, str(g.user_id))
        response = jsonify([portfolio_summary(row) for row in records])
        response.headers["Cache-Control"] = "no-store, private"
        return response
    except Exception as exc:
        app.logger.warning("Loan portfolio load failed: %s", type(exc).__name__)
        return jsonify(error="Unable to load loan summaries. Please try again.",
                       code="portfolio_unavailable"), 503


@app.route("/api/loans", methods=["POST"])

@require_workspace_access

def create_loan():

    # UUID-based default labels avoid an unnecessary count query and races.

    loan_id = str(uuid.uuid4())

    fields = empty_fields()

    label = "New Loan"

    access = g.billing_access
    if access.get("access_type") == "package":
        created = _db.rpc("create_package_loan", {
            "p_user_id":str(g.user_id), "p_mode":access["mode"], "p_loan_id":loan_id,
            "p_label":label, "p_fields":fields,
        }).execute().data
        if created is not True:
            return jsonify(error="All purchased packages have been used. Buy another in Settings → Billing.",
                           code="package_required"), 402
        return jsonify(id=loan_id,label=label,fields=fields),201

    if access.get("access_type") == "paid":
        if not allocate_subscription_loan(loan_id, create=True, label=label, fields=fields):
            return jsonify(error="Your monthly new-loan package allowance has been used.", code="monthly_limit"),402
        return jsonify(id=loan_id,label=label,fields=fields),201

    result = (_db.table("loans").insert({

        "id": loan_id, "user_id": g.user_id,

        "label": label, "fields": fields

    }).execute())

    record = result.data[0]

    return jsonify({"id": record["id"], "label": record["label"],

                    "fields": record["fields"]}), 201

@app.route("/api/loans/<loan_id>", methods=["GET"])

@require_workspace_access

def get_loan(loan_id):

    record = user_loan(loan_id)

    if record is None:

        return jsonify({"error": "Loan not found"}), 404

    fields = empty_fields()

    saved = record.get("fields") or {}

    fields.update({key: saved.get(key, "") for key in ALL_FIELDS})

    fields["STATE"] = document_state(fields["STATE"])

    fields["PAYMENT_ROWS"] = clean_payment_rows(saved.get("PAYMENT_ROWS"))

    fields["LENDER_DISCLOSURE_ROWS"] = clean_lender_disclosure_rows(saved.get("LENDER_DISCLOSURE_ROWS"))

    return jsonify({"id": record["id"], "label": record["label"],

                    "fields": fields})

@app.route("/api/loans/<loan_id>", methods=["PUT"])

@require_workspace_access

def update_loan(loan_id):

    record = user_loan(loan_id)

    if record is None:

        return jsonify({"error": "Loan not found"}), 404

    body = request.get_json(silent=True) or {}

    if not isinstance(body, dict) or not isinstance(body.get("fields"), dict):

        return jsonify({"error": "A fields object is required"}), 400

    submitted = body["fields"]

    saved = record.get("fields") or {}

    fields = empty_fields()

    fields.update(saved)

    # Allow older frontends to omit newly added fields without erasing them.

    fields.update({key: submitted[key] for key in ALL_FIELDS if key in submitted})
    state = document_state(fields.get("STATE"))
    saved_state = document_state(saved.get("STATE"))
    if state not in TEMPLATES_BY_STATE:
        return jsonify(error="Unsupported loan state."), 400

    # Preserve the marker for explicitly fictional records from the old review
    # workflow. New customer records never carry that marker.
    sample_record = saved.get("REVIEW_SAMPLE_CONFIRMED") == "yes"
    fields["REVIEW_SAMPLE_CONFIRMED"] = "yes" if sample_record else ""
    # Retire the previous review-only acknowledgement: it is not required for
    # saving, previewing or generating under normal document access.
    fields.pop("TX_GA_DRAFT_ACKNOWLEDGED", None)

    if state != saved_state and state not in TX_GA_STATES:
        for key in (*TX_GA_SCOPE_FIELDS, "REVIEW_TX_NON_HOMESTEAD"):
            fields[key] = ""
    if state in TX_GA_STATES:
        fields["STATE"] = state
        if state == "GA":
            fields["TRUSTEE"] = fields["TRUSTEE_ADDRESS"] = fields["REVIEW_TX_NON_HOMESTEAD"] = ""
        if not isinstance(fields.get("LEGAL_DESCRIPTION"), str) or len(fields["LEGAL_DESCRIPTION"]) > 30000:
            return jsonify(error="Legal description must be text, at most 30,000 characters."), 400


    if "PAYMENT_ROWS" in submitted:

        fields["PAYMENT_ROWS"] = clean_payment_rows(submitted["PAYMENT_ROWS"])

    if "LENDER_DISCLOSURE_ROWS" in submitted:

        fields["LENDER_DISCLOSURE_ROWS"] = clean_lender_disclosure_rows(submitted["LENDER_DISCLOSURE_ROWS"])

    label_value = body.get("label")

    label = label_value.strip() if isinstance(label_value, str) else ""

    label = label or default_label(fields)

    result = (_db.table("loans").update({

        "label": label, "fields": fields,

        "updated_at": datetime.now().astimezone().isoformat()

    }).eq("id", loan_id).eq("user_id", g.user_id).execute())

    if not result.data:

        return jsonify({"error": "Loan not found"}), 404

    return jsonify({"id": loan_id, "label": label, "fields": fields})

@app.route("/api/loans/<loan_id>", methods=["DELETE"])

@require_workspace_access

def delete_loan(loan_id):

    if user_loan(loan_id) is None:

        return jsonify({"error": "Loan not found"}), 404

    (_db.table("loans").delete()

     .eq("id", loan_id).eq("user_id", g.user_id).execute())

    return jsonify({"deleted": loan_id})

# =====================

# API: GENERATE DOCUMENTS FOR A SAVED LOAN

# =====================

# Document preview: render the same templates and context as the download workflow.



# No generated loan file is persisted; conversion happens in a temporary directory.



@app.route("/api/loans/<loan_id>/preview", methods=["POST"])



@require_document_access()



def preview_document(loan_id):



    record = user_loan(loan_id)



    if record is None:



        return jsonify({"error": "Loan not found"}), 404

    fields = record.get("fields") or {}



    state = document_state(fields.get("STATE"))

    if state not in TEMPLATES_BY_STATE:



        return jsonify({"error": "Unsupported loan state."}), 400

    # FL Full Set is a standalone file; CA package is multiple separate documents.



    available = ({"Full Set": FULL_SET_BY_STATE[state]} if state in FULL_SET_BY_STATE



                 else {key: TEMPLATES_BY_STATE["CA"][key]



                       for key in ("Note", "Deed of Trust", "Boiler", "Oral Disclosure")})



    payload = request.get_json(silent=True) or {}



    document_key = payload.get("document")



    if not isinstance(document_key, str):



        document_key = "Full Set" if state in FULL_SET_BY_STATE else "Note"



    if document_key not in available:



        return jsonify({"error": "That document cannot be previewed for this state."}), 400

    template_name = available[document_key]



    template_path = resolve_template_path(template_name)



    if not template_path.is_file():



        return jsonify({"error": f"Template file not found: {template_name}"}), 500

    try:



        validate_document_fields(fields)
        context = build_context(fields)



        with tempfile.TemporaryDirectory(prefix="zapdocs_preview_") as tmp:



            tmpdir = Path(tmp)



            docx_path = tmpdir / "document.docx"



            doc = render_state_template(template_path, context, state)



            doc.save(str(docx_path))



            pdf_path = convert_docx_to_pdf(docx_path, tmpdir)



            pdf_bytes = Path(pdf_path).read_bytes()

        response = send_file(io.BytesIO(pdf_bytes), mimetype="application/pdf",



                             as_attachment=False, download_name="Zapdocs_Preview.pdf")



        response.headers["Cache-Control"] = "no-store, private"



        response.headers["X-Content-Type-Options"] = "nosniff"



        return response



    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    except Exception as exc:



        app.logger.exception("PDF document preview failed")



        # Avoid exposing backend filesystem paths and internal errors to end users.



        if "No DOCX-to-PDF renderer is available" in str(exc):



            return jsonify({"error": "PDF preview is unavailable on the server. Install LibreOffice on the backend host."}), 503



        return jsonify({"error": "Unable to render this document preview. Check the backend logs."}), 500

@app.route("/api/loans/<loan_id>/generate", methods=["POST"])

@require_document_access(full_package=True)

def generate(loan_id):

    """Download the Florida Full Set directly or the original California ZIP.

    CA: Note, Deed of Trust, Boiler, Oral Disclosure only.

    FL: generate only the Florida Full Set template as a direct DOCX download.

    Servicing Agreement and Lender Disclosure remain on their separate endpoints.

    """

    record = user_loan(loan_id)

    if record is None:

        return jsonify({"error": "Loan not found"}), 404

    fields = record.get("fields") or {}
    state = document_state(fields.get("STATE"))

    try:
        validate_document_fields(fields)
        context = build_context(fields)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    loan_number = context.get("LOAN_NUMBER") or "loan"

    state = document_state(fields.get("STATE"))

    if state not in TEMPLATES_BY_STATE:

        return jsonify({"error": "Unsupported loan state."}), 400

    if state == "CA":

        document_keys = ("Note", "Deed of Trust", "Boiler", "Oral Disclosure")

        templates_to_render = {

            key: TEMPLATES_BY_STATE["CA"][key] for key in document_keys

        }

    else:

        # FL, TN, TX and GA download a combined Full Set without an outer ZIP.
        template_file = FULL_SET_BY_STATE[state]
        template_path = resolve_template_path(template_file)
        try:
            if not template_path.is_file():
                return jsonify({"error": f"Template file not found: {template_file}"}), 500
            document = render_state_template(template_path, context, state)
            docx_buffer = io.BytesIO()
            document.save(docx_buffer)
            docx_buffer.seek(0)
            response = send_file(
                docx_buffer,
                as_attachment=True,
                download_name=f"Full_Set_Loan_{safe_filename_part(loan_number, 'loan')}.docx",
                mimetype="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            )
            response.headers["Cache-Control"] = "no-store, private"
            return response
        except ValueError as exc:
            return jsonify(error=str(exc)), 400
        except Exception:
            app.logger.exception("%s Full Set generation failed", state)
            return jsonify({"error": f"Could not generate the {state} Full Set."}), 500

    safe_loan_number = safe_filename_part(loan_number, "loan")

    zip_buffer = io.BytesIO()

    try:

        with zipfile.ZipFile(zip_buffer, "w", compression=zipfile.ZIP_DEFLATED) as zf:

            for doc_label, template_file in templates_to_render.items():

                template_path = resolve_template_path(template_file)

                if not template_path.is_file():

                    return jsonify({"error": f"Template file not found: {template_file}"}), 500

                document = DocxTemplate(str(template_path))

                document.render(context)

                docx_buffer = io.BytesIO()

                document.save(docx_buffer)

                filename = f"{safe_filename_part(doc_label, 'Document')}_Loan_{safe_loan_number}.docx"

                zf.writestr(filename, docx_buffer.getvalue())

        zip_buffer.seek(0)

        return send_file(

            zip_buffer,

            as_attachment=True,

            download_name=f"Loan_{safe_loan_number}_Documents.zip",

            mimetype="application/zip",

        )

    except Exception as exc:

        app.logger.exception("Word document package generation failed")

        return jsonify({

            "error": "Could not generate the Word document package.",

            "details": str(exc),

        }), 500

# Standalone California Mortgage Loan Disclosure Statements (editable PDF).
# Same authenticated standalone entitlement as the existing disclosure buttons.
@app.post("/api/loans/<loan_id>/generate-mlds/<form>")
@require_document_access()
def generate_mlds_pdf(loan_id, form):
    if form not in ("882", "885"):
        return jsonify(error="Unknown MLDS form."), 404
    record = user_loan(loan_id)
    if record is None:
        return jsonify(error="Loan not found."), 404
    fields = record.get("fields") or {}
    if document_state(fields.get("STATE")) != "CA":
        return jsonify(error="MLDS RE 882 and RE 885 are California forms."), 400
    try:
        from mlds import generate_mlds
        stream, filename = generate_mlds(form, fields)
    except (ModuleNotFoundError, FileNotFoundError):
        return jsonify(error="MLDS templates or PDF dependencies are missing on the server. Install the MLDS files and pypdf."), 503
    except Exception as exc:
        app.logger.warning("MLDS RE %s generation failed: %s", form, type(exc).__name__)
        return jsonify(error="Unable to generate the editable MLDS PDF."), 500
    response = send_file(stream, mimetype="application/pdf", as_attachment=True, download_name=filename)
    response.headers["Cache-Control"] = "no-store, private"
    return response


# The servicing agreement and lender disclosure use their existing separate buttons.

@app.route("/api/loans/<loan_id>/generate-lender-instructions", methods=["POST"])

@require_document_access()

def generate_lender_instructions(loan_id):

    record = user_loan(loan_id)

    if record is None:

        return jsonify({"error": "Loan not found"}), 404

    fields = record.get("fields") or {}

    try:
        context = build_context(fields)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    loan_number = context.get("LOAN_NUMBER") or "loan"

    state = document_state(fields.get("STATE"))

    if state not in TEMPLATES_BY_STATE:

        return jsonify({"error": "Unsupported loan state."}), 400

    doc_key = LENDER_INSTRUCTIONS_DOC_KEY.get(state)

    template_file = TEMPLATES_BY_STATE.get(state, {}).get(doc_key) if doc_key else None

    if not template_file:

        return jsonify({

            "error": f"No lender instructions template is configured for {state}."

        }), 400

    if not (BASE_DIR / template_file).is_file():
        return jsonify({"error": f"Missing {state} template: {template_file}"}), 400
    doc = DocxTemplate(str(BASE_DIR / template_file))

    doc.render(context)

    doc_buffer = io.BytesIO()

    doc.save(doc_buffer)

    doc_buffer.seek(0)

    filename = f"Lender_Instructions_Loan_{loan_number}.docx"

    return send_file(

        doc_buffer,

        as_attachment=True,

        download_name=filename,

        mimetype="application/vnd.openxmlformats-officedocument.wordprocessingml.document",

    )

# =====================

# API: GENERATE LENDER DISCLOSURE ONLY (single .docx, not a zip)

# State-specific disclosure statement templates.

# =====================

@app.route("/api/loans/<loan_id>/generate-disclosure", methods=["POST"])

@require_document_access()

def generate_disclosure(loan_id):

    record = user_loan(loan_id)

    if record is None:

        return jsonify({"error": "Loan not found"}), 404

    fields = record.get("fields") or {}

    try:

        disclosure_rows = build_lender_disclosure_rows(fields) if str(fields.get("STATE") or "FL").upper() == "CA" or any(any(r.values()) for r in clean_lender_disclosure_rows(fields.get("LENDER_DISCLOSURE_ROWS"))) else []

        context = build_context(fields)

        context["LENDER_DISCLOSURE_ROWS"] = disclosure_rows

    except ValueError as exc:

        return jsonify({"error": str(exc)}), 400



    loan_number = context.get("LOAN_NUMBER") or "loan"

    state = document_state(fields.get("STATE"))

    if state not in TEMPLATES_BY_STATE:

        return jsonify({"error": "Unsupported loan state."}), 400

    doc_key = LENDER_DISCLOSURE_DOC_KEY.get(state)

    template_file = TEMPLATES_BY_STATE.get(state, {}).get(doc_key) if doc_key else None

    if not template_file:

        return jsonify({

            "error": f"No lender disclosure template is configured for {state}. "

                     f"Check the state-specific template configuration."

        }), 400

    if not (BASE_DIR / template_file).is_file():
        return jsonify({"error": f"Missing {state} template: {template_file}"}), 400
    doc = DocxTemplate(str(BASE_DIR / template_file))

    doc.render(context)

    doc_buffer = io.BytesIO()

    doc.save(doc_buffer)

    doc_buffer.seek(0)

    filename = f"Lender_Disclosure_Loan_{loan_number}.docx"

    return send_file(

        doc_buffer,

        as_attachment=True,

        download_name=filename,

        mimetype="application/vnd.openxmlformats-officedocument.wordprocessingml.document",

    )

# =====================

# API: GENERATE KEY PROVISIONS SUMMARY ONLY (single .docx, not a zip)

# Works for both FL and CA — built directly with python-docx, no template file.

# =====================

@app.route("/api/loans/<loan_id>/generate-key-provisions", methods=["POST"])

@require_document_access()

def generate_key_provisions(loan_id):

    record = user_loan(loan_id)

    if record is None:

        return jsonify({"error": "Loan not found"}), 404

    fields = record.get("fields") or {}

    if str(fields.get("STATE") or "FL").strip().upper() != "CA":

        return jsonify({"error": "Standalone summary generation is only supported for California."}), 400

    context = build_context(fields)

    loan_number = context.get("LOAN_NUMBER") or "loan"

    state = (fields.get("STATE") or "FL").strip().upper()

    if state not in TEMPLATES_BY_STATE:

        return jsonify({"error": "Unsupported loan state."}), 400

    doc = build_key_provisions_docx(fields, context, state)

    doc_buffer = io.BytesIO()

    doc.save(doc_buffer)

    doc_buffer.seek(0)

    filename = f"Key_Provisions_Summary_Loan_{safe_filename_part(loan_number, 'loan')}.docx"

    return send_file(

        doc_buffer,

        as_attachment=True,

        download_name=filename,

        mimetype="application/vnd.openxmlformats-officedocument.wordprocessingml.document",

    )

# =====================

# SERVE REACT BUILD

# =====================

@app.route("/", defaults={"path": ""})

@app.route("/<path:path>")

def serve_react(path):

    if path == "api" or path.startswith("api/"):
        abort(404)
    if path in {"sitemap-loan-document.xml", "sitemap-loan-documents.xml"}:
        return redirect("/sitemap.xml", code=301)
    if path.endswith(".html"):
        if path in {"workspace.html", "index.html"}:
            return redirect("/app" if path == "workspace.html" else "/", code=301)
        if (re.fullmatch(r"[a-z0-9-]+(?:/[a-z0-9-]+)*", path[:-5])
                and (Path(app.static_folder) / path).is_file()):
            return redirect("/" + path[:-5], code=301)
        abort(404)
    if path:
        from werkzeug.utils import safe_join
        candidate = safe_join(app.static_folder, path)
        if candidate and os.path.isfile(candidate):
            return send_from_directory(app.static_folder, path)
        if path.startswith("assets/") or Path(path).suffix:
            abort(404)

    route = path.rstrip("/")
    if route in {"app", "admin", "signup", "beta", "free-trial", "interactive-demo"}:
        return send_from_directory(app.static_folder, "workspace.html")
    if not route:
        return send_from_directory(app.static_folder, "index.html")
    if route != "workspace" and re.fullmatch(r"[a-z0-9-]+(?:/[a-z0-9-]+)*", route):
        return send_from_directory(app.static_folder, route + ".html")
    abort(404)

if __name__ == "__main__":

    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", "5000")),

            debug=os.environ.get("FLASK_DEBUG") == "1")
