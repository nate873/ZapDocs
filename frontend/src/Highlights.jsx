import {ArticleCard} from "./Insights"
import { Building2, FileText, Layers, Users, Wallet, Workflow } from "lucide-react"
import { TileIcon } from "./Marketing"
import {usePublicPlans} from "./usePublicPlans"

const cases={
  "/california-loan-documents":"A $325,000 Oakland renovation loan closes in May. Compare vesting and trustee details on the deed of trust with the title file. Check the note, agreement and oral disclosure in the combined draft. Ask the reviewer whether an editable RE 882 or RE 885 is appropriate.",
  "/florida-loan-documents":"A Tampa LLC borrows $210,000 for a rental. Confirm the county and legal exhibit on the mortgage against title, then compare the note’s first payment with the settlement worksheet before sending servicing instructions.",
  "/tennessee-loan-documents":"A Nashville rental refinance has a $190,000 balance and a new trustee. Enter the approved trustee in the loan record and check both the note’s maturity and the deed of trust in the combined package.",
  "/georgia-loan-documents":"A Macon warehouse purchase is secured by two parcels. Reconcile both parcels on Exhibit A with the security deed. Check the secured note, loan and security agreement and guaranty for consistent entity names.",
  "/texas-loan-documents":"A Dallas company seeks a $460,000 warehouse loan. Confirm business purpose and nonhomestead eligibility with counsel first. Review the deed of trust, secured note, agreement, guaranty and Exhibit A in the combined output."
}
const questions={
  "/private-lenders":["What can I reuse on a repeat loan?","Start with the saved participant profile. Verify the payee and current address, then check the new note amount and dates independently.","/features/saved-profiles"],
  "/broker-workflows":["Which documents can I prepare for investors?","For California and Florida, check your account for eligible lender disclosure and servicing drafts. Check the lender names against approved funding instructions.","/investor-documents"],
  "/loan-originators":["How do I hand off a changed closing date?","Update the saved loan, confirm the accrual period and regenerate affected drafts. Tell the closing reviewer which version replaces the earlier note.","/loan-closing-documents"],
  "/document-generation":["Does correcting a record change an earlier download?","Generate a new draft and replace the superseded copy in your closing file. Recheck the note and exhibits together.","/resources/automation"]
}
const vendors=[
  ["ZapDocs","/pricing","Private lenders preparing state packages from saved records","Compare proposed and live rates on the pricing page."],
  ["DossDocs","https://dossdocs.com/pricing/","Brokers and lenders using package questionnaires","Verify individual package rates on the vendor pricing page."],
  ["DocMagic","https://www.docmagic.com/","Mortgage teams evaluating document generation and digital mortgage tools","Request a quote covering integrations."],
  ["Lightning Docs","https://lightningdocs.ai/solutions/","Private lending teams evaluating loan document generation","Confirm volume and package fees."],
  ["GoDocs","https://godocs.com/","Commercial lenders evaluating commercial loan documentation","Request terms for your transaction types."],
  ["The Mortgage Office","https://www.themortgageoffice.com/","Teams evaluating origination, servicing or fund management","Request module-specific pricing."],
  ["Automate Loan Docs","https://www.automateloandocs.com/","Private lenders evaluating AI-assisted loan documentation","Verify package scope and redraw fees."]
]
const compare={
  "/lightning-docs-alternative":[0,3],
  "/godocs-alternative":[0,4],
  "/the-mortgage-office-alternative":[0,5],
  "/automate-loan-docs-alternative":[0,6],
  "/dossdocs-alternative":[0,1],
  "/docmagic-alternative":[0,2],
  "/best-loan-document-software-for-small-lenders":[0,1,2,3,4,5,6],
  "/loan-document-software-comparison":[0,1,2,3,4,5,6]
}
function HomeAnswers(){
  const {plans}=usePublicPlans()
  return <section className="zd-library zd-extra">
    <nav><a href="/interactive-demo">Try the interactive demo</a><a href="/sample-documents">Browse sample documents</a><a href="/resources">ZapDocs Insights</a></nav>
    <h2>What does ZapDocs prepare?</h2>
    <p>Private lenders and brokers can prepare promissory notes and state-specific mortgages, deeds of trust or security deeds. For eligible files in California and Florida, explore <a href="/investor-documents">lender disclosures and servicing agreements</a>.</p>
    <h2>Can I import a title report?</h2>
    <p>Where enabled, <a href="/ai-preliminary-title-report-extraction">Smart Prelim Import</a> suggests property and title order fields from a PDF. Compare the values with the report and choose what to import. Have qualified professionals review title and closing documents.</p>
    <div className="mk"><h2>From ZapDocs Insights</h2><div className="zd-grid mk-cards journal-grid">{["closing-checklist","smart-import","combined-ltv"].map(slug=><ArticleCard key={slug} slug={slug}/>)}</div></div>
    <h2>How much does a package cost?</h2>
    <p>Check the plan status below. Rates marked proposed are subject to confirmation.</p>
    <div className="zd-grid">{plans.map(plan=><article key={plan.id}><strong>{plan.name} · {plan.live?"Available":"Proposed"}</strong><br/>${plan.rate} per {plan.unit}{plan.limit&&" · up to "+plan.limit+" new packages"}</article>)}</div>
    <nav><a className="zd-button" href="/pricing">Check current pricing</a><a href="/tools/loan-document-preparation-cost-calculator">Compare manual costs</a><a href="/demo">Book a demo</a></nav>
  </section>
}
export function Highlights({path}){
  if(path==="/") return <HomeAnswers/>
  if(Object.hasOwn(cases,path)) return <section className="zd-library zd-extra">
    <a href="/resources/closing-checklist">See the loan closing checklist</a><h2>Fictional closing example</h2><p>{cases[path]}</p>
    <p>Standalone servicing and lender disclosure downloads are limited to California and Florida. <a href="/supported-states">Check current draft and standalone download options</a>. Confirm transaction requirements with local counsel.</p>
    <nav><a href="/supported-states">Compare coverage</a><a href="/pricing">Pricing</a><a href="/demo">Request a walkthrough</a></nav>
  </section>
  if(Object.hasOwn(questions,path)){
    const [q,a,url]=questions[path]
    return <section className="zd-library zd-extra"><h2>{q}</h2><p>{a}</p><a href={url}>Explore this workflow</a></section>
  }
  if(path==="/dossdocs-alternative"||path==="/best-loan-document-software-for-small-lenders") return null
  return <ComparisonTable path={path}/>
}
function PlanRates(){
  const {plans}=usePublicPlans()
  return <ul>{plans.map(plan=><li key={plan.id}>{plan.name} · {plan.live?"Live":"Proposed"} ${plan.rate}/{plan.unit}</li>)}</ul>
}
export function ComparisonTable({path}){
  if(!Object.hasOwn(compare,path)) return null
  return <section id="vendor-comparison" className="mk-table"><h2>Private lending software alternatives</h2>
    <p>Product scope reviewed January 1, 2027. Vendor names link to primary sources. Check current terms directly. Draft generation, origination and payment servicing are separate purchasing decisions.</p>
    <div className="mk-scroll" role="region" aria-label="Vendor comparison" tabIndex={0}><table><thead><tr><th>Product</th><th>Who should evaluate it</th><th>Pricing check</th></tr></thead>
      <tbody>{compare[path].map(i=>{
        const [name,url,fit,cost]=vendors[i]
        return <tr key={url}><th scope="row"><TileIcon icon={[FileText,Users,Workflow,Layers,Building2,Wallet,FileText][i]}/><a href={url}>{name}</a></th><td>{fit}</td><td>{cost}{i===0&&<PlanRates/>}</td></tr>
      })}</tbody></table></div>
    <h3>What to verify in a trial</h3>
    <p>ZapDocs prepares editable drafts in California, Florida, Tennessee, Texas and Georgia. Small teams can test a saved loan, review suggested title fields and regenerate after a correction. Keep payment collection and servicing ledgers in a separate system.</p>
    <p>Ask each vendor to show the same state package and an edited export. Request a written list of included forms, onboarding costs, supported integrations and AI review controls. Confirm whether servicing requires another module.</p>
    <nav><a href="/pay-per-loan-document-software">Compare package pricing</a><a href="/resources/platform-trial">Run a side-by-side trial</a><a href="/loan-document-software-comparison">Compare platforms</a><a href="/dossdocs-alternative">DossDocs comparison</a><a href="/best-loan-document-software-for-small-lenders">Small lender shortlist</a></nav>
  </section>
}
