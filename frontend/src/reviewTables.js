// Source-to-draft checks for the original Insights collection.
export const reviewTables={
  "closing-checklist":[
    ["Signed approval","Read the principal, interest basis and maturity against the note. Mark the approved version in the closing index."],
    ["Title instructions","Compare the vested name with the security instrument. Account for each parcel on the exhibit."],
    ["Settlement figures","Reconcile fees and prepaid days to the funding instructions, then replace earlier distribution copies."]],
  "automation":[
    ["Reusable profile","Verify a returning lender’s current name and address before inserting either into the next file."],
    ["AI suggestion","Trace a suggested parcel number to its PDF page. Keep a missing continuation page on the exception list."],
    ["Generated draft","Check every occurrence of a corrected amount, including amounts written in words and the payment illustration."]],
  "preparation-costs":[
    ["Volume","Count distinct new packages in each month. Treat redraws separately to avoid overstating plan usage."],
    ["Staff cost","Multiply time by a consistent hourly cost. Count review on both sides of the comparison."],
    ["Vendor quote","Check what happens at the package limit. Exclude hypothetical overages until the vendor supplies a rate."]],
  "notes-and-deeds":[
    ["Borrower","Match the legal entity name to the approval. Ask counsel about any difference between borrower and property owner."],
    ["Debt reference","Read the note date and amount against the debt identified in the deed of trust."],
    ["Trustee","Confirm the approved trustee details independently from the lender profile."]],
  "mortgage-vs-deed":[
    ["Florida mortgage","Compare the mortgagor and mortgagee with the approved party list and verify the exhibit."],
    ["California, Tennessee or Texas deed of trust","Check trustee details in the specific state draft. Keep the correct recording instructions with it."],
    ["Georgia security deed","Check grantor and grantee capacity and the complete description against the Georgia title file."]],
  "california-mlds":[
    ["RE 882","Compare the traditional form’s loan amount and settlement charges to current instructions."],
    ["RE 885","Review the proposed payment terms and potential changes against the full approved schedule."],
    ["Both forms","Review broker compensation and amounts paid to others separately. Reconcile the edited output against the current DRE form."]],
  "prelim-review":[
    ["Header","Match the report number and effective date. A familiar property can have several reports."],
    ["Property schedule","Compare leading zeros, parcel count and every continuation reference. Flag a partial extraction."],
    ["Exceptions","Ask a title professional about exceptions and referenced documents before treating the file as ready."]],
  "interest-only":[
    ["Monthly interest","At 9% on a constant $200,000, annual interest is $18,000. Twelve equal periods give $1,500 each."],
    ["Principal","After eleven interest-only payments, the outstanding principal remains $200,000."],
    ["Maturity","Add the remaining unpaid interest once. For a partially amortizing structure, calculate the balance after scheduled principal payments instead."]],
  "multiple-investors":[
    ["Allocation","Reconcile contributions to the funded amount. Record the rounding convention for fractional percentages."],
    ["Notices","Verify each lender’s contact information against approved instructions before producing individual outputs."],
    ["Servicing handoff","Give the servicer the approved allocation and effective date. Confirm receipt when a share changes."]],
  "software-selection":[
    ["First file","Record setup time, required configuration and any forms that require outside help."],
    ["Repeat file","Reuse one approved lender and change the property. Check that earlier collateral data stays out of the new export."],
    ["Late correction","Ask a second reviewer to locate the current draft and identify the version it replaced."]],
  "business-purpose":[
    ["Proceeds","Compare the approved budget with the disbursement instructions and flag new personal uses."],
    ["Occupancy","Check the latest borrower statement against the original application. Escalate conflicting answers."],
    ["Classification","Record the professional decision and its supporting facts before using the selected package."]]
}