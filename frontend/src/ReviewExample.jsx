import {guides} from "./guides"
import {STATES} from "./coverage"
import {Samples} from "./Samples"

const cases={
  "/loan-document-software":["file-intake","Example Capital funds $240,000 through an LLC. Enter the approved signer once, then compare the borrower name and capacity across the note, collateral instrument and exhibits."],
  "/hard-money-loan-document-software":["interest-only","A $240,000 advance at 10% costs $2,000 per equal month on an interest-only basis. If no principal has been repaid, the last full payment includes $240,000 plus $2,000 before fees."],
  "/private-lending-software":["multiple-investors","Two lenders contribute $150,000 and $90,000. Reconcile the $240,000 total to the note, then check the names and allocations against the approved instructions before sharing drafts."],
  "/business-purpose-loan-documents":["business-purpose","A rental borrower revises the budget to include personal spending. Pause the package, update the use-of-funds record and obtain a fresh classification decision from counsel."],
  "/commercial-loan-document-software":["guarantor-review","A warehouse buyer owns two adjoining parcels through one company. Match both legal descriptions to the approved collateral and check each guarantor separately from the company signer."],
  "/bridge-loan-document-software":["bridge-exit","A six-month $240,000 bridge at 10% produces $12,000 interest over six equal monthly periods at a constant balance. Check that the exit timeline covers the $240,000 principal at maturity."],
  "/fix-and-flip-loan-documents":["rehab-budget","Of a $300,000 commitment, $60,000 is held back for repairs. Confirm the interest basis and draw conditions with the reviewer. A fixed monthly illustration cannot model a changing funded balance."],
  "/dscr-loan-documents":["rental-file","A rent roll shows $3,200 monthly including $800 projected for a vacant unit. Separate projected and collected income and reconcile approved terms with the note. Keep underwriting calculations in the credit file."],
  "/ai-preliminary-title-report-extraction":["smart-import","A second parcel appears only in a continuation exhibit. Verify every imported description against the complete source before accepting a suggestion or generating drafts."],
  "/california-mlds-generator":["california-mlds","A broker changes a fee from $900 to $750. Reconcile the updated line with the settlement figures and recheck the editable form before delivery. Ask a qualified reviewer to confirm the applicable form."]
}
const local={
  CA:["california-mlds","Confirm vesting, trustee, county, recording instructions and any broker fee changes. Review the note, deed of trust, security agreement, supplemental provisions and oral disclosure."],
  FL:["florida-file","Compare county, mortgage description, brokerage information and borrower capacity against the approved file."],
  TN:["notes-and-deeds","Verify trustee details and compare the prepaid period with the first scheduled payment."],
  TX:["guarantor-review","Confirm trustee, approved business purpose and property eligibility. The Texas workflow excludes a prepayment premium."],
  GA:["mortgage-vs-deed","Check the county, grantor, grantee and parcel exhibit on the security deed. The Georgia workflow excludes a prepayment premium."]
}
export function ReviewExample({path}){
  const state=STATES.find(item=>item.path===path)
  const entry=state?local[state.code]:cases[path]
  if(!entry)return null
  const [slug,text]=entry
  const limited=["TN","GA","TX"].includes(state?.code)
  return <section className="zseo-container zseo-section">
    <h2>{state?state.name+" package review":"Fictional file review"}</h2>
    <p>{text}</p>
    {state&&<>
      {state.code!=="CA"&&<p>The combined file includes the key provisions summary, secured note, {state.instrument.toLowerCase()}, loan and security agreement, compliance agreement, hazard insurance disclosure, conditional approval, guaranty, anti-money-laundering declaration, business purpose certification, non-owner occupancy certificate, arbitration terms and environmental indemnity. Check state notices and exhibits with counsel.</p>}
      <h3>Separate downloads</h3><p>{state.standalone}</p>
      <h3>Payment review</h3><p>{limited?"Use fixed interest-only or prepaid interest. Deferred interest is unsupported.":"Check the selected payment schedule and any prepaid period against the approved terms."} At a constant $240,000 balance and 10% annual interest, an equal monthly period costs $2,000 before fees. Confirm day count and maturity separately.</p>
      <Samples state={state.code} compact/>
    </>}
    <div className="zseo-links"><a href={"/resources/"+slug}>{guides[slug][1]}</a>
      <a href="/sample-documents">Sample documents</a><a href="/supported-states">Compare state packages</a>
      <a href="/tools">Free lending calculators</a><a href="/interactive-demo">Try the interactive demo</a>
    </div>
  </section>
}