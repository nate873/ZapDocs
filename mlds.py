"""Populate the editable California DRE RE 882 / RE 885 disclosure templates.

Uses the saved loan fields only. Missing fee, payoff, escrow, penalty,
certification and comparison information stays blank for manual completion.
"""
from datetime import datetime
from decimal import Decimal, InvalidOperation
from pathlib import Path
import io
import re

BASE_DIR = Path(__file__).resolve().parent
TEMPLATES = {"882": "mlds_re882.pdf", "885": "mlds_re885.pdf"}


def value(fields, key):
    raw = fields.get(key)
    return " ".join(str(raw).split()) if isinstance(raw, (str, int, float, Decimal)) and not isinstance(raw, bool) else ""


def first(fields, *keys):
    return next((v for k in keys if (v := value(fields, k))), "")


def decimal(value_text):
    try:
        d = Decimal(value_text.replace(",", "").replace("$", "").replace("%", "").strip())
        return d if d.is_finite() and d >= 0 else None
    except (InvalidOperation, AttributeError, ValueError):
        return None


def money(d):
    return f"{d:,.2f}" if d is not None else ""


def parse_date(s):
    for fmt in ("%Y-%m-%d", "%m/%d/%Y", "%m/%d/%y", "%B %d, %Y", "%b %d, %Y", "%B %d %Y"):
        try:
            return datetime.strptime(s, fmt).date()
        except ValueError:
            pass
    return None


def term_months(s):
    m = re.fullmatch(r"(\d+)\s*(months?|mos?|years?|yrs?)?", s, re.I)
    if not m:
        return None
    n = int(m[1]) * (12 if (m[2] or "").lower().startswith(("y",)) else 1)
    return n if 0 < n <= 600 else None


def common(fields):
    names = [value(fields, k) for k in ("BORROWER_1", "BORROWER_2")]
    borrower = first(fields, "VESTING") or " and ".join(dict.fromkeys(n for n in names if n))
    prop_line = ", ".join(x for x in [value(fields, "PROPERTY_ADDRESS"), value(fields, "PROPERTY_CITY"),
        " ".join(x for x in [value(fields, "PROPERTY_STATE") or "CA", value(fields, "PROPERTY_ZIP")] if x)] if x) if value(fields, "PROPERTY_ADDRESS") else ""
    broker = first(fields, "BROKERAGE", "BROKERAGE_NAME")
    lender = first(fields, "LENDER", "LENDER_NAME")
    broker_address = ", ".join(x for x in [value(fields, "BROKERAGE_ADDRESS"), value(fields, "BROKERAGE_CITYSTATEZIP")] if x)
    principal = decimal(value(fields, "LOAN_AMOUNT"))
    rate = decimal(value(fields, "INTEREST_RATE"))
    balloon = decimal(value(fields, "BALLOON_PAYMENT"))
    regular = decimal(value(fields, "MONTHLY_PAYMENT"))
    # The regular-interest amount in ZapDocs is not P&I and may differ from
    # the actual scheduled first installment. Prefer the explicit first
    # non-balloon schedule row when describing the proposed loan.
    rows = fields.get("PAYMENT_ROWS")
    first_payment = None
    if isinstance(rows, list):
        for row in rows:
            if isinstance(row, dict) and not re.search(r"balloon|payoff|maturity", value(row, "DESCRIPTION"), re.I):
                d = decimal(value(row, "AMOUNT"))
                if d is not None:
                    first_payment = d
                    break
    structure = value(fields, "PAYMENT_STRUCTURE")
    if first_payment is None and structure in ("", "interest_only", "prepaid"):
        first_payment = regular
    maturity = parse_date(value(fields, "MATURITY_DATE"))
    months = term_months(value(fields, "LOAN_TERM"))
    installments = value(fields, "NUMBER_OF_PAYMENTS")
    return dict(borrower=borrower, property=prop_line, broker=broker, lender=lender,
                broker_address=broker_address, principal=principal, rate=rate,
                balloon=balloon, monthly=regular, first_payment=first_payment,
                maturity=maturity, months=months, installments=installments,
                structure=structure, representative=first(fields, "BROKER_REPRESENTATIVE", "BROKERAGE_REP"),
                dre=value(fields, "DRE"), nmls=value(fields, "NMLS"))


def field_values(form, fields):
    c = common(fields)
    r = c["rate"]
    rate = format(r, "f") if r is not None and r <= 100 else ""
    principal, balloon, months, maturity = c["principal"], c["balloon"], c["months"], c["maturity"]
    loan_amount = money(principal) if principal is not None and principal > 0 else ""
    if form == "882":
        out = {k: c[k] for k in ("borrower", "property", "broker", "lender", "broker_address", "representative", "dre", "nmls")}
        out.update(broker_name=c["broker"], loan_amount=loan_amount, rate=rate,
                   term_years=str(months // 12) if months is not None else "",
                   term_months=str(months % 12) if months is not None else "",
                   installments=c["installments"] if c["installments"].isdigit() else "")
        # The RE 882 line is explicitly P&I. ZapDocs' standard payment field
        # is labeled "Regular Monthly Interest Payment"; do not mislabel it.
        # If there is a single scheduled payment amount, it is the actual
        # proposed installment (interest only means principal portion zero).
        if c["structure"] in ("", "interest_only", "prepaid") and c["first_payment"] == c["monthly"]:
            out["monthly_payment"] = money(c["monthly"])
        if rate:
            out["fixed_rate"] = "/Yes"
        if balloon is not None and balloon > 0:
            out["balloon_yes"] = "/Yes"
            out["balloon_amount"] = money(balloon)
            if maturity:
                out["balloon_date"] = maturity.strftime("%m/%d/%Y")
        elif balloon == 0:
            out["balloon_no"] = "/Yes"
        return {k: v for k, v in out.items() if v != ""}
    if form != "885":
        raise ValueError("Unknown MLDS form.")
    out = {
        "Borrower’s Names": c["borrower"],
        "description": c["property"],
        "Enter Name of Real Estate Broker": c["broker"],
        "Enter Name of Lender (if known)": c["lender"],
        "Proposed Loan Amount": loan_amount,
        "Proposed Interest Rate": rate,
        "Name of broker": c["broker"],
        "Broker’s Representative": c["representative"],
        "Broker's address": c["broker_address"],
        "LOAN AMOUNT": loan_amount,
    }
    # The saved CA Note uses the contractual fixed interest rate; any
    # reduced-payment tiers do not change the stated note rate.
    if c["lender"]:
        out["Name of Lender if Known Checkbox"] = "/Yes"
    if rate:
        out["Proposed Interest Rate  - Checkbox  for Fixed Rate"] = "/Yes"
    if months is not None:
        whole_years = months % 12 == 0
        out["Proposed Loan Term"] = str(months // 12 if whole_years else months)
        out["Proposed Loan Term - Checkbox  for " + ("Years" if whole_years else "Months")] = "/Yes"
        # The comparison grid left-hand heading explicitly asks for years.
        if whole_years:
            out["Loan term in years"] = str(months // 12)
    if balloon is not None and balloon > 0:
        out["Ballon Payment - Checkbox for Yes"] = "/Yes"
        out["balloon payment amount"] = money(balloon)
        if maturity:
            out["Day of Balloon Payment"] = maturity.strftime("%d")
            out["Month of Balloon Payment"] = maturity.strftime("%m")
            out["Year of Balloon Payment"] = maturity.strftime("%Y")
    elif balloon == 0:
        out["Ballon Payment - Checkbox for No"] = "/Yes"

    # Sections IV–IX are skipped for a fixed-rate loan. Instead describe the
    # proposed loan in the final column on the comparison page. No invented
    # five-year comparisons for a short-term bridge loan, and no certification.
    if c["structure"] in ("interest_only", "prepaid", "neg_am"):
        out["Type of Loan"] = "Fixed rate" if rate else ""
        out["Amortization"] = "Interest only" if c["structure"] != "neg_am" else "Deferred interest"
        info = []
        if months:
            info.append(f"{months} months")
        if c["first_payment"] is not None:
            info.append(f"Initial payment ${money(c['first_payment'])}")
        if balloon is not None and balloon > 0:
            info.append(f"Balloon ${money(balloon)}")
        out["Explanation of Type of Proposed Loan Product"] = "\n".join(info)
    return {k: v for k, v in out.items() if v != ""}


def generate_mlds(form, fields):
    """Return a fresh, portable, editable PDF and a safe attachment name."""
    from pypdf import PdfReader, PdfWriter
    from pypdf.generic import NameObject, DictionaryObject, TextStringObject, NumberObject, FloatObject, ArrayObject
    if form not in TEMPLATES:
        raise ValueError("Unknown MLDS form.")
    reader = PdfReader(BASE_DIR / TEMPLATES[form])
    if reader.is_encrypted and not reader.decrypt(""):
        raise ValueError("Disclosure template cannot be opened.")
    writer = PdfWriter(clone_from=reader)
    # Preserve page and widget content, while excluding the embedded HTML
    # attachment from the source form (not needed for the PDF disclosure).
    names_ref = writer.root_object.get("/Names")
    names = names_ref.get_object() if names_ref else None
    if names and "/EmbeddedFiles" in names:
        del names[NameObject("/EmbeddedFiles")]
    if form == "882":
        acro = writer.root_object["/AcroForm"]
        font = DictionaryObject({
            NameObject("/Type"): NameObject("/Font"),
            NameObject("/Subtype"): NameObject("/Type1"),
            NameObject("/BaseFont"): NameObject("/Helvetica"),
            NameObject("/Encoding"): NameObject("/WinAnsiEncoding"),
        })
        acro[NameObject("/DR")] = DictionaryObject({NameObject("/Font"): DictionaryObject({
            NameObject("/Helv"): writer._add_object(font)
        })})
        acro[NameObject("/DA")] = TextStringObject("/Helv 0 Tf 0 g")
    values = field_values(form, fields)
    available = writer.get_fields()
    missing = values.keys() - available.keys()
    if missing:
        raise ValueError("Disclosure template fields do not match the configured form.")
    # Make sure original blank boxes can be toggled off, not only on.
    # Some RE 885 widgets omit an /Off appearance.
    if form == "885":
        from pypdf.generic import DecodedStreamObject, ArrayObject
        for page in writer.pages:
            for ref in page.get("/Annots", []):
                widget = ref.get_object()
                if widget.get("/FT") == "/Btn":
                    ap = widget.get("/AP", {}).get("/N")
                    if isinstance(ap, DictionaryObject) and "/Off" not in ap:
                        from pypdf.generic import FloatObject
                        rect = widget["/Rect"]
                        stream = DecodedStreamObject()
                        stream.set_data(b"")
                        stream.update({NameObject("/Type"): NameObject("/XObject"), NameObject("/Subtype"): NameObject("/Form"),
                            NameObject("/BBox"): ArrayObject([NumberObject(0), NumberObject(0), FloatObject(float(rect[2]-rect[0])), FloatObject(float(rect[3]-rect[1]))])})
                        ap[NameObject("/Off")] = writer._add_object(stream)
                        if "/AS" not in widget:
                            widget[NameObject("/AS")] = NameObject("/Off")
    # Mark both forms as editable; generate actual appearance streams (do not
    # rely on a reader's NeedAppearances behavior).
    # The added RE882 widgets share empty appearance objects when saved by
    # MuPDF. Rebuild each populated text appearance independently so no
    # value propagates into another widget through a shared stream.
    for page in writer.pages:
        for ref in page.get("/Annots", []):
            widget = ref.get_object()
            if widget.get("/FT") == "/Tx" and str(widget.get("/T", "")) in values:
                widget.pop(NameObject("/AP"), None)
                if form == "885" and str(widget.get("/T")) in ("Day of Balloon Payment", "Month of Balloon Payment", "Year of Balloon Payment"):
                    # Original year widget is very narrow. Use auto-fit.
                    da = str(widget.get("/DA", "/Helv 0 Tf 0 g"))
                    widget[NameObject("/DA")] = TextStringObject(re.sub(r"(?<= )\d+(?:\.\d+)?(?= Tf)", "7", da))
                    if str(widget.get("/T")) == "Year of Balloon Payment":
                        rect = widget["/Rect"]
                        widget[NameObject("/Rect")] = ArrayObject([rect[0], rect[1], FloatObject(254), rect[3]])
    writer.update_page_form_field_values(None, values, auto_regenerate=False)
    stream = io.BytesIO()
    writer.write(stream)
    stream.seek(0)
    number = re.sub(r"[^A-Za-z0-9_-]+", "_", value(fields, "LOAN_NUMBER")).strip("_")[:80] or "loan"
    return stream, f"RE_{form}_Loan_{number}_Draft.pdf"
