import {fieldNotes} from "./FieldNotes"
﻿const note = ["Cornell Legal Information Institute — Promissory note","https://www.law.cornell.edu/wex/promissory_note"]
const deed = ["Cornell Legal Information Institute — Deed of trust","https://www.law.cornell.edu/wex/deed_of_trust"]
const disclosure = ["CFPB — Closing disclosure explainer (consumer example)","https://www.consumerfinance.gov/owning-a-home/closing-disclosure/"]
const title = ["California Department of Insurance — Title insurance","https://www.insurance.ca.gov/01-consumers/105-type/95-guides/03-res/Title-Insurance.cfm"]
const purpose = ["CFPB — Regulation Z § 1026.3 and official commentary","https://www.consumerfinance.gov/rules-policy/regulations/1026/3/"]
const dre = ["California DRE — RE 882","https://www.dre.ca.gov/files/pdf/forms/re882.pdf"]
const interest = ["CFPB — Interest-only loans","https://www.consumerfinance.gov/ask-cfpb/what-is-an-interest-only-loan-en-101/"]

// Category, title, direct answer, review steps, fictional case, reference, next step.
export const guides = {
  "closing-checklist":["Closing","Private money loan closing document checklist",
    "Start with a signed-off term sheet, party and authority records, the title file and settlement figures. Match each input to an output before releasing a draft.",
    "Before drafting, verify the borrowing entity, vesting, signer capacity, principal, rate and maturity. Identify the applicable note, security instrument, exhibits, guaranties and disclosures with counsel. Assign a reviewer and source document to each item.",
    "Before signing, compare the payment dates on the note with the settlement calculation. Check every attached exhibit against the approved title file. Mark prior versions obsolete. After signing, track executed copies, recording status and the servicing handoff separately.",
    "Elm Street LLC moves funding from Friday to Monday. Recheck prepaid interest, first payment and maturity assumptions, replace affected drafts and ask settlement to acknowledge the new version.",disclosure,"/loan-closing-documents"],
  "automation":["Operations","How private lenders automate loan documents",
    "Give each repeated field a single approved source. Automation saves copying time but can spread an incorrect value through an entire package.",
    "Inventory a completed file. Mark values that repeat across the note, security instrument and lender instructions. Separate reusable party information from deal-specific facts such as the collateral, funded balance and loan dates.",
    "Test a new workflow by changing one term in a fictional loan. Generate fresh drafts and search every output for both values. Record which exhibits and external instructions still need manual changes. Reserve release authority for a second review.",
    "A $180,000 approval becomes $185,000. The reviewer expects a revised principal and payment, checks the written amount as well as digits and confirms that the legal description stayed unchanged.",note,"/document-generation"],
  "preparation-costs":["Operations","What does loan document preparation cost?",
    "Compare cost per completed package, including corrections, review and time spent on files that never close.",
    "Track intake, document entry, checking and redraws separately for a month. Multiply staff hours by loaded hourly cost. Add vendor invoices and allocate monthly fees across completed files. Keep third-party services that both methods require on both sides.",
    "Model low and high volume months. Check package definitions, redraw fees, cancellation treatment and subscription limits. Compare the estimate with the actual invoice after a pilot. Time released for other work does not automatically reduce payroll.",
    "Six files use 15 staff hours at $48 plus $180 of outside preparation. That is $900, or $150 each. If only five close for the same spend, the cost per closing rises to $180.",["ZapDocs — Pricing and allowance terms","/pricing"],"/tools/loan-document-preparation-cost-calculator"],
  "notes-and-deeds":["Documents","Promissory notes and deeds of trust",
    "The note records repayment terms. A deed of trust connects that debt to real property through a security arrangement involving a trustee.",
    "Read the note first. Identify the obligor, payee, initial principal, payment calculation and maturity. Check how a partial first month or principal reduction affects the schedule. Keep a list of terms that appear in more than one document.",
    "Then compare the deed of trust with title evidence. Check vesting, trustee, beneficiary, legal description and the reference to the obligation. A difference between a borrower and a property owner warrants review, even when the mailing address matches.",
    "River LLC signs a note while the draft deed names River Holdings LLC. Pause release and obtain confirmation of ownership, approved parties and signing authority before editing either name.",note,"/documents/deed-of-trust"],
  "mortgage-vs-deed":["Documents","Mortgage vs. deed of trust vs. security deed",
    "Both can secure a real estate debt. A deed of trust typically identifies a trustee alongside the trustor and beneficiary. A mortgage generally identifies a mortgagor and mortgagee. The Georgia package uses a security deed. Check its grantor, grantee and property exhibit against the approved file.",
    "Select the security instrument with local counsel using the property jurisdiction and transaction facts. Do not infer enforcement procedures from the document title. Compare the roles on the proposed instrument with the approved ownership and lender information.",
    "For a multi-state team, keep separate checklists for recording details, acknowledgments and exhibits. When copying a prior file, clear state-dependent fields before entering the new property. Check the return address and county on the final draft.",
    "A team accustomed to Florida opens a Tennessee loan. It changes from a mortgage workflow to a deed of trust and obtains trustee details before circulating the package.",deed,"/supported-states"],
  "california-mlds":["Documents","California MLDS RE 882 and RE 885",
    "RE 882 is California’s traditional mortgage loan disclosure statement. RE 885 addresses nontraditional products. Confirm applicability and the current form with a qualified California reviewer.",
    "Collect the proposed rate, payment changes, term, compensation, charges and net proceeds. Bring the full payment schedule to the reviewer. A file label such as bridge or business purpose alone cannot answer which disclosure obligations apply.",
    "After form selection, reconcile each populated amount with the fee worksheet. Check for missing estimates, payment changes, dates and signature fields. Preserve the reviewed version separately from any later correction and confirm delivery requirements.",
    "A broker adds a processing fee after preparing a draft. Reconcile the fee breakdown and proceeds, then ask the reviewer whether the change affects timing or delivery before sending the revised form.",dre,"/california-mlds-generator"],
  "prelim-review":["Operations","How to verify preliminary title report data extraction",
    "Treat extracted values as suggestions. Compare each one with the source page before moving it into a loan record.",
    "Start with the report version and title order. Locate the property address and county, then compare parcel digits, punctuation and leading zeros. Keep the mailing address separate from the collateral address. A street address cannot substitute for the legal description.",
    "If pages conflict or the PDF contains multiple parcels, leave uncertain fields unselected and request clarification. Review exceptions and vesting separately with the title professional. Recheck imported fields when a revised report arrives.",
    "An order covers parcels 002-17 and 002-18. The suggested value contains only 002-17. Hold the import and confirm which parcels secure the loan before preparing an exhibit.",title,"/ai-preliminary-title-report-extraction"],
  "interest-only":["Loan terms","Interest-only loans and balloon payments",
    "During an interest-only period, scheduled interest payments leave principal outstanding. Check the exit payment separately from the regular monthly amount.",
    "Identify the funded balance, annual rate, accrual basis and payment dates. For equal monthly periods at a constant balance, divide annual interest by twelve. For daily accrual, use the agreed day count and year denominator.",
    "Build a separate maturity row showing remaining principal, accrued interest and applicable fees. Check whether a rate change or amortization begins before maturity. Reconcile the last interest period with the payoff to avoid counting it twice.",
    "At 9% on $200,000, equal monthly interest is $1,500. With no principal reductions and a full final month unpaid, the final principal plus interest is $201,500 before other charges.",interest,"/tools/interest-only-payment-calculator"],
  "multiple-investors":["Operations","Preparing loan documents for multiple investors",
    "Reconcile investor amounts to the approved principal before preparing instructions. Confirm separately who should appear on each document.",
    "Maintain a restricted allocation worksheet with approved legal names, capacities, committed amounts and funding status. Match the sum to the loan and flag rounding differences. Ask counsel to confirm how direct lenders, an agent or a separate entity should be identified.",
    "Check lender disclosures and servicing instructions against the approved structure. Confirm package availability for the state and access level. Verify changes through an established contact channel and limit each recipient to the information they need.",
    "Oak contributes $90,000 and Pine $210,000 to a $300,000 file. Their 30% and 70% funding shares reconcile. The team still needs approved distribution instructions before assigning any fees or payments.",note,"/investor-documents"],
  "software-selection":["Operations","Choosing loan document software for a small lending team",
    "Evaluate a representative closing and a late change with the people who will actually prepare and review the file.",
    "Set pass criteria first. List required state packages, individual forms, editable output needs and who can access each file. Distinguish drafting from application intake and post-closing collections. Request sample outputs for counsel to inspect.",
    "Time the first draft and a correction separately. Record every value entered twice, every outside form and every unresolved exception. Price the same workload across vendors using written quotes with setup, redraw and cancellation terms.",
    "A two-person office closes four files most months but eight in June. It tests both volumes and discovers that a missing standalone form requires an extra outside step on every second closing.",["ZapDocs — Package directory","/supported-states"],"/best-loan-document-software-for-small-lenders"],
  "business-purpose":["Closing","Preparing business-purpose real estate loan documents",
    "Document the actual use of proceeds and occupancy facts before choosing a package. An LLC name alone cannot establish the purpose of the credit.",
    "Collect a use-of-funds breakdown, property use, ownership evidence, signer authority and the approved repayment structure. Escalate mixed use, personal proceeds or possible owner occupancy for professional review before relying on any exemption.",
    "Once the reviewer confirms the workflow, compare purpose representations with the application and closing instructions. Reconcile the note, security instrument, exhibits and any guaranty. Check transaction-specific requirements again after a material change.",
    "A planned rental renovation now includes funds for a personal expense. The preparer pauses drafting, records the revised allocation and requests a new classification decision.",purpose,"/business-purpose-loan-documents"]
}

for(const item of fieldNotes) if(item.status==="published") guides[item.slug]=item.body
