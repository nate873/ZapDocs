
from pathlib import Path
from datetime import datetime
from uuid import uuid4
from docxtpl import DocxTemplate
from jinja2 import Environment, StrictUndefined
import re

# ==========================================
# FILE LOCATIONS
# ==========================================

BASE_DIR = Path(__file__).resolve().parent

TEMPLATE_PATH = BASE_DIR / "ZapDocs_License_Agreement_Template.docx"
OUTPUT_DIR = BASE_DIR / "generated_agreements"

OUTPUT_DIR.mkdir(exist_ok=True)


# ==========================================
# INPUT HELPER
# ==========================================

def ask(label, default=None):

    while True:

        if default is not None:
            value = input(f"{label} [{default}]: ").strip()
        else:
            value = input(f"{label}: ").strip()

        if value:
            return value

        if default is not None:
            return default

        print("This field is required.")


# ==========================================
# GENERATE LICENSE AGREEMENT
# ==========================================

def generate_agreement():

    print("\n" + "=" * 60)
    print("ZAPDOCS LICENSE AGREEMENT GENERATOR V2")
    print("=" * 60)

    if not TEMPLATE_PATH.exists():
        print(f"\nTemplate not found: {TEMPLATE_PATH}")
        return

    # ======================================
    # AGREEMENT DATE
    # ======================================

    print("\n--- AGREEMENT INFORMATION ---\n")

    agreement_date = ask(
        "Agreement date",
        datetime.now().strftime("%B %d, %Y")
    )

    # ======================================
    # LICENSOR - THE NEPTUNE WAY LLC
    # ======================================

    print("\n--- ZAPDOCS INFORMATION ---\n")

    licensor_address = ask(
        "The Neptune Way LLC full address"
    )

    licensor_signer_name = ask(
        "ZapDocs authorized signer name"
    )

    licensor_signer_title = ask(
        "ZapDocs signer title",
        "Managing Member"
    )

    governing_state = ask(
        "Governing state",
        "Florida"
    )

    venue_county = ask(
        "Venue county"
    )

    # ======================================
    # LICENSEE - PRIVATE LENDER
    # ======================================

    print("\n--- PRIVATE LENDER INFORMATION ---\n")

    licensee_name = ask(
        "Lender's legal company name"
    )

    licensee_entity_description = ask(
        "Entity description",
        "a Florida limited liability company"
    )

    licensee_address = ask(
        "Lender's full company mailing address"
    )

    licensee_signer_name = ask(
        "Lender's authorized signer full name"
    )

    licensee_signer_title = ask(
        "Lender's signer title",
        "President"
    )

    # ======================================
    # EXHIBIT A - FEES
    # ======================================

    print("\n--- PRICING INFORMATION ---\n")

    setup_fee = ask(
        "One-time setup fee",
        "$0.00"
    )

    annual_maintenance_fee = ask(
        "Annual maintenance fee",
        "$0.00"
    )

    pricing_plan = ask(
        "Pricing plan",
        "Complimentary Beta Access"
    )

    pricing_terms = ask(
        "Pricing terms",
        "Free during the beta testing period. "
        "No automatic paid subscription. "
        "Any future paid subscription requires "
        "a separate written agreement."
    )

    extension_fee = ask(
        "Basic extension fee",
        "$0.00"
    )

    # ======================================
    # SYSTEM REQUIREMENTS
    # ======================================

    print("\n--- SYSTEM REQUIREMENTS ---\n")

    system_requirements = ask(
        "Minimum system requirements",
        "A computer with internet access, "
        "a modern web browser, and Microsoft Word "
        "or compatible document editing software."
    )

    # ======================================
    # ALL 17 WORD TEMPLATE CODES
    # ======================================

    context = {

        "AGREEMENT_DATE": agreement_date,

        "LICENSOR_ADDRESS": licensor_address,
        "LICENSOR_SIGNER_NAME": licensor_signer_name,
        "LICENSOR_SIGNER_TITLE": licensor_signer_title,

        "LICENSEE_NAME": licensee_name,
        "LICENSEE_ENTITY_DESCRIPTION": licensee_entity_description,
        "LICENSEE_ADDRESS": licensee_address,
        "LICENSEE_SIGNER_NAME": licensee_signer_name,
        "LICENSEE_SIGNER_TITLE": licensee_signer_title,

        "GOVERNING_STATE": governing_state,
        "VENUE_COUNTY": venue_county,

        "SETUP_FEE": setup_fee,
        "ANNUAL_MAINTENANCE_FEE": annual_maintenance_fee,
        "PRICING_PLAN": pricing_plan,
        "PRICING_TERMS": pricing_terms,
        "EXTENSION_FEE": extension_fee,

        "SYSTEM_REQUIREMENTS": system_requirements,

    }

    # ======================================
    # GENERATE DOCUMENT
    # ======================================

    try:

        doc = DocxTemplate(TEMPLATE_PATH)

        template_fields = doc.get_undeclared_template_variables()

        missing_fields = template_fields - context.keys()

        if missing_fields:

            print("\nERROR: Missing template fields:")

            for field in sorted(missing_fields):
                print(f" - {field}")

            return

        doc.render(
            context,
            jinja_env=Environment(undefined=StrictUndefined),
            autoescape=True
        )

        safe_company_name = re.sub(
            r"[^a-zA-Z0-9_-]",
            "_",
            licensee_name
        )[:100]

        date_stamp = datetime.now().strftime("%Y%m%d")

        filename = (
            f"ZapDocs_License_Agreement_"
            f"{safe_company_name}_"
            f"{date_stamp}_"
            f"{uuid4().hex[:8]}.docx"
        )

        output_path = OUTPUT_DIR / filename

        doc.save(output_path)

        print("\n" + "=" * 60)
        print("AGREEMENT GENERATED SUCCESSFULLY")
        print("=" * 60)

        print(f"\nCompany: {licensee_name}")
        print(f"Signer: {licensee_signer_name}")
        print(f"Title: {licensee_signer_title}")
        print(f"Plan: {pricing_plan}")
        print(f"Fields populated: {len(template_fields)}")

        print(f"\nDocument saved to:\n{output_path}")

        print("\nReview the document before sending through Adobe Sign.")

    except Exception as error:

        print(f"\nERROR: {error}")


# ==========================================
# RUN SCRIPT
# ==========================================

if __name__ == "__main__":
    generate_agreement()
