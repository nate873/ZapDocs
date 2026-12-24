import { useEffect, useMemo, useState } from "react";
import Header from "./Header.jsx";
import { useSiteSeo } from "./SiteSeo.js";

// Existing workflows plus current beta, pricing, AI extraction and MLDS guidance.
// Keep commercial rates labeled as proposed unless the pricing page confirms live availability.
const ARTICLES = [
  // Getting started
  { id:"demo", topic:"Getting started", q:"How do I schedule a demo?", a:"Visit the demo page to request a complimentary walkthrough. Tell us what states you lend in and your approximate monthly loan volume. No payment is required for a demo.", link:["Request a demo","/demo"] },
  { id:"beta", topic:"Getting started", q:"How do I request free beta access?", a:"ZapDocs beta is invitation-only and complimentary for approved lending professionals. Request early access through the demo form. If ZapDocs has already invited you, use the beta enrollment page. No card is required for beta access.", link:["Join with an invitation","/beta"] },
  { id:"onboarding", topic:"Getting started", q:"What do I need to get started?", a:"Coordinate account access with ZapDocs, complete the client intake form, and review and sign the applicable license agreement when required. Use fictional loan data to learn the document workflow before evaluating real transactions." },
  { id:"browser", topic:"Getting started", q:"Do I need to install any software?", a:"No. The ZapDocs workspace is accessed through a web browser. You may need a compatible document or PDF editor to review downloaded files." },
  { id:"first-loan", topic:"Getting started", q:"How do I create my first loan?", a:"Sign in, open Loans or New Loan, choose the state, and enter the terms, borrower, collateral, lender and payment information. Save the loan, then preview and generate the available documents. Use fictional data during initial testing.", link:["Open ZapDocs","/app"] },
  { id:"states", topic:"Getting started", q:"Which states and loan types are supported?", a:"ZapDocs lists California, Florida, Tennessee, Texas and Georgia document workflows. California, Tennessee and Texas use deed-of-trust workflows; Florida has a mortgage workflow; Georgia has a security-deed workflow. Document scope, loan types and individual outputs depend on the transaction, state and account access. Confirm availability before use.", link:["View supported states","/supported-states"] },
  { id:"edit-loan", topic:"Getting started", q:"Can I reopen or change an existing loan?", a:"Yes. Open Loans and select the saved record. Review and update values, save the record, and regenerate any affected documents where supported. Previously downloaded files do not automatically change; commercial revision and billing policies depend on the applicable agreement." },
  { id:"profiles", topic:"Getting started", q:"How do reusable profiles work?", a:"Save frequently used lender, brokerage, trustee or servicing information in the reusable profiles area, where supported. Apply the appropriate profile to a new loan and verify every populated field before saving.", link:["Explore saved profiles","/features/saved-profiles"] },
  // Pricing and billing
  { id:"pricing", topic:"Pricing & billing", q:"How much does ZapDocs cost?", a:"Approved beta access is complimentary. Proposed commercial pricing is $99 per new package (Pay As You Go), $399 per month for up to 10 new packages (Professional), and $799 per month for up to 25 new packages (Business). Proposed rates are not binding offers. The pricing page distinguishes live availability from proposed rates; confirm your actual plan and terms before purchase.", link:["View pricing and availability","/pricing"] },
  { id:"payg", topic:"Pricing & billing", q:"Is there a pay-as-you-go option?", a:"The proposed Pay As You Go plan is $99 per new document package with no monthly subscription. It is intended for occasional transactions and can be purchased only once ZapDocs enables that plan in live checkout. Confirm the included outputs and revision terms.", link:["Check plan availability","/pricing"] },
  { id:"plans", topic:"Pricing & billing", q:"What is the difference between Professional and Business?", a:"Professional proposes a $399 monthly subscription with up to 10 new loan packages; Business proposes $799 per month with up to 25 new packages. Verify any current configured rates, entitlements and allowances on the pricing page and in your applicable agreement.", link:["Compare plans","/pricing"] },
  { id:"volume", topic:"Pricing & billing", q:"What if I generate more than 25 new packages per month?", a:"Contact ZapDocs about your higher-volume workflow. Enterprise pricing, overage fees and any extra services need confirmation; do not assume a package beyond your allowance is included.", link:["Discuss higher-volume plans","/demo"] },
  { id:"billing", topic:"Pricing & billing", q:"How will I be billed?", a:"Once account access is approved, use Settings → Billing to view available paid options. Commercial payment methods, charges, renewal, overages and canceled transactions are governed by the applicable checkout terms and signed agreement. Beta access does not require a payment card.", link:["View pricing","/pricing"] },
  { id:"billing-access", topic:"Pricing & billing", q:"Where can I see my plan or manage billing?", a:"Sign into ZapDocs and open Settings → Billing. Review the current plan, any displayed allowance, and available billing management options. If the plan or balance looks incorrect, contact support before purchasing or generating another paid package." },
  { id:"plan-change", topic:"Pricing & billing", q:"Can I cancel or change my subscription?", a:"If you have an active paid subscription, open Settings → Billing to see available management options. Review your agreement and checkout terms for the effective date, renewal, cancellation and any applicable charges. Contact support if an option is unavailable." },
  { id:"redraws", topic:"Pricing & billing", q:"Will I be charged again if I regenerate documents or cancel a transaction?", a:"Saved loans can be edited and documents regenerated where supported. Commercial revision, redraw, overage and canceled-transaction billing policies must be confirmed under your applicable agreement. Do not assume a revised or canceled deal is automatically free." },
  // Documents
  { id:"full-set", topic:"Documents", q:"How do I generate a complete loan package?", a:"Open the loan, confirm the selected state and completed fields, save the current record and choose the available full-package generation option. Open the downloaded package and review all included files before distribution or signing.", link:["View document outputs","/document-outputs"] },
  { id:"servicing", topic:"Documents", q:"Can I generate servicing agreements separately?", a:"Where your state and account support it, select the standalone Servicing Agreement option. Complete the lender, servicer and servicing date fields first, and verify the generated agreement is appropriate for the transaction." },
  { id:"lender-disclosures", topic:"Documents", q:"How do I generate lender disclosures?", a:"Complete the relevant disclosure fields, including lender share and payment schedule where applicable, then select the available Lender Disclosures output. Confirm form coverage and required disclosures with the responsible professional." },
  { id:"preview", topic:"Documents", q:"How can I preview documents?", a:"Use the available document or terms preview tools in the loan workspace. Save the current loan before previewing and compare the displayed values to the source data. Preview availability can depend on plan, state and server configuration.", link:["Explore document previews","/features/document-preview"] },
  { id:"correct", topic:"Documents", q:"How do I correct a document after downloading it?", a:"Correct and save the source loan record, then regenerate the affected files where supported. Previously downloaded versions are not updated automatically. If documents have been signed, consult your closing professional about appropriate corrections." },
  { id:"legal", topic:"Documents", q:"Do generated documents replace legal review?", a:"No. ZapDocs prepares document drafts from structured data and is not a law firm. Have qualified counsel verify document selection, calculations, transaction terms and legal requirements before use. ZapDocs does not provide a title opinion, make lending decisions or service loans." },
  { id:"samples", topic:"Documents", q:"Can I see sample documents before using ZapDocs?", a:"The sample document library provides fictional field illustrations and outlines the available preparation workflows. These examples are not actual generated packages or agreements for signature. Request a demo to discuss available document outputs.", link:["Explore sample documents","/sample-documents"] },
  { id:"customization", topic:"Documents", q:"Can I customize templates or integrate my loan origination system (LOS)?", a:"Discuss your specific requirements with ZapDocs. The pricing guide does not promise custom template work or particular LOS or CRM integrations. Confirm scope, timeline and pricing before relying on an integration or customization.", link:["Discuss your requirements","/demo"] },
  // Loan payments (distinct from subscription billing)
  { id:"monthly-interest", topic:"Loan payments", q:"How is monthly interest calculated?", a:"The monthly interest estimate for an interest-only loan is principal × annual interest rate ÷ 12. Confirm the agreed day-count convention, irregular periods, contractual payment obligations and actual interest calculations independently; other conventions may produce different results." },
  { id:"payment-schedule", topic:"Loan payments", q:"How do I populate a payment schedule?", a:"Enter the loan amount, annual interest rate, first payment date and loan term or maturity date. Use the available calculation controls, then review the installment count, dates, prepaid amounts and final balloon before generating documents." },
  { id:"balloon", topic:"Loan payments", q:"Can I enter my own balloon amount?", a:"Where the transaction workflow permits, enter and review the agreed balloon payment. Confirm whether final-period interest or additional amounts are included and that the note and security instrument are consistent." },
  { id:"prepaid", topic:"Loan payments", q:"How do prepaid payments work?", a:"Enter the agreed prepaid months and review the total, first and last prepaid periods, and first payment due. Prepaid interest is not necessarily a prepayment penalty; confirm the separate contractual terms with the closing team." },
  { id:"tiers", topic:"Loan payments", q:"Can I use multiple payment tiers?", a:"Where supported, add the payment schedule rows with their payment counts, starting dates, rates and amounts. Review the resulting timeline for gaps, overlaps and payments on or after maturity." },
  { id:"deferred", topic:"Loan payments", q:"What about deferred interest?", a:"For supported deferred-interest structures, review each reduced-payment tier and the agreed method of deferral or capitalization. Confirm the amount deferred, any applicable compounding and the final balloon against the actual agreement." },
  // AI and disclosures
  { id:"prelim", topic:"AI & California MLDS", q:"What is Smart Prelim Import?", a:"Smart Prelim Import suggests selected property fields from a supported preliminary title report PDF, such as address, county, APN and title order number. Review the source, accept only verified fields, then finish the loan record manually. It is a review-first data-entry feature, not a title opinion or verification service.", link:["Explore AI prelim extraction","/ai-preliminary-title-report-extraction"] },
  { id:"prelim-states", topic:"AI & California MLDS", q:"Which states support AI preliminary title report extraction?", a:"The current public workflow lists California, Florida and Tennessee where Smart Prelim Import is enabled. Availability may vary by account, report and server configuration. Texas and Georgia document workflows do not imply AI import is enabled in those states." },
  { id:"prelim-error", topic:"AI & California MLDS", q:"Why does Smart Prelim Import say it is unavailable?", a:"First confirm your account has eligible access, the selected state is supported, and your PDF meets the displayed upload limits. If the feature says it is disabled on the server, contact support with the exact error using a fictional or redacted example. You can still enter verified information manually." },
  { id:"mlds", topic:"AI & California MLDS", q:"Can ZapDocs generate California MLDS RE 882 and RE 885?", a:"The California workspace offers separate RE 882 and RE 885 drafts for eligible access. Available loan fields populate the original PDF form layout; download the editable PDF, check the information and complete any applicable missing fields.", link:["View California MLDS generator","/california-mlds-generator"] },
  { id:"mlds-form", topic:"AI & California MLDS", q:"Does ZapDocs tell me which MLDS form to use?", a:"No. Review the current California DRE form instructions and transaction facts with your broker or qualified professional to identify the appropriate form. ZapDocs prepares an editable draft, not a completed or certified disclosure.", link:["Read the MLDS workflow guide","/california-mlds-generator"] },
  // Troubleshooting
  { id:"template", topic:"Troubleshooting", q:"Why am I seeing a missing template error?", a:"Check the selected state and document type. The server may not have the relevant template available. Save the loan and report the exact error, state and document type to support without including confidential loan data." },
  { id:"blank", topic:"Troubleshooting", q:"Why are fields blank or template codes visible in my documents?", a:"Check that the relevant source fields were saved and that conditional values, such as a second borrower, are applicable. Regenerate the documents after correcting the information. If required fields remain blank or template codes are visible, report the document name and affected field." },
  { id:"pdf", topic:"Troubleshooting", q:"Why won't my PDF preview load?", a:"Save your loan, refresh the page and try the available preview again. PDF previews depend on a server-side document renderer. If the problem persists, provide the exact error, state and document type." },
  { id:"signin", topic:"Troubleshooting", q:"Why can't I sign in?", a:"Verify the email address, follow any email confirmation or sign-in recovery instructions and try again. If your account is not approved for beta, coordinate access with ZapDocs. Never send your password or verification codes." },
  { id:"download", topic:"Troubleshooting", q:"What should I do if a document download fails?", a:"Confirm the loan was saved, the requested document is available and your account has the necessary access. Check the on-screen error and browser download controls. Contact support with the error and document type if the issue persists. Do not repeatedly purchase the same package to troubleshoot." },
  // Account and privacy
  { id:"borrower-data", topic:"Account & privacy", q:"Can I share borrower information with support?", a:"Use fictional or redacted examples only. Do not send Social Security numbers, tax IDs, bank details, passwords, signed documents or unredacted borrower records through ordinary email." },
  { id:"privacy", topic:"Account & privacy", q:"How do I request help with my account data?", a:"Contact support using your account email. Explain the request without including confidential borrower details. Review the Privacy Policy for more information about data practices.", link:["Privacy policy","/privacy"] },
  { id:"security", topic:"Account & privacy", q:"Should I use real borrower data during beta testing?", a:"Use fictional or appropriately redacted data during initial testing. Review the security guidance and verify access controls and operational procedures before using live borrower information.", link:["Read security guidance","/security"] },
];

const TOPICS = ["All topics", ...new Set(ARTICLES.map(article => article.topic))];
const normalize = value => String(value || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

export function filterHelpArticles(query, topic = "All topics") {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return ARTICLES.filter(article =>
    (topic === "All topics" || topic === article.topic) &&
    words.every(word => normalize([article.topic, article.q, article.a, article.link?.[0]].join(" ")).includes(word))
  );
}

export default function HelpCenter() {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("All topics");
  const results = useMemo(() => filterHelpArticles(query, topic), [query, topic]);
  const canonical = "https://zapdocs.app/help-center";
  const title = "ZapDocs Help Center | Loan Documents, Pricing & Support";
  useSiteSeo({
    title,
    description: "Get help with ZapDocs beta access, pricing, loan document generation, AI preliminary title report import, California MLDS forms and account support.",
    canonical,
    schemaJson: JSON.stringify({ "@context":"https://schema.org", "@graph":[
      { "@type":"WebPage", "@id":canonical+"#webpage", name:title, url:canonical, isPartOf:{"@id":"https://zapdocs.app/#website"}, publisher:{"@id":"https://zapdocs.app/#organization"}, breadcrumb:{"@id":canonical+"#breadcrumb"} },
      { "@type":"BreadcrumbList", "@id":canonical+"#breadcrumb", itemListElement:[
        {"@type":"ListItem", position:1, name:"Home", item:"https://zapdocs.app/"},
        {"@type":"ListItem", position:2, name:"Help Center", item:canonical}
      ] }
    ] })
  });
  useEffect(() => { window.scrollTo(0, 0); }, []);
  const go = path => () => window.location.assign(path);
  const clear = () => { setQuery(""); setTopic("All topics"); };
  const chooseTopic = value => setTopic(value);

  return <>
    <Header onLaunch={go("/app")} onHome={go("/")} onPricing={go("/pricing")} onDemo={go("/demo")}/>
    <div className="zhc2">
      <style>{`
        .zhc2{--ink:#101333;--blue:#3823ee;--muted:#535e73;--line:#e0e5ee;--soft:#f5f6fb;font-family:Inter,system-ui,sans-serif;line-height:1.55;color:var(--ink);background:white;min-height:100vh}
        .zhc2 *{box-sizing:border-box}.zhc2 a{color:var(--blue);text-decoration:none}.zhc2 a:hover{text-decoration:underline}.zhc2 button,.zhc2 input{font:inherit;color:inherit}.zhc2 :focus-visible{outline:3px solid #6587f5;outline-offset:4px}.zhc2-wrap{max-width:1220px;margin:auto;padding:0 28px}
        .zhc2-hero{padding:48px 0 44px;background:radial-gradient(ellipse at top right,#e5e8ff,transparent 75%),#f7f8fd;border-bottom:1px solid var(--line)}.zhc2-crumb{display:flex;gap:9px;font-size:13px;color:var(--muted);margin:0 0 18px}.zhc2-kicker{color:var(--blue);font-size:12px;font-weight:800;letter-spacing:.1em;text-transform:uppercase}
        .zhc2 h1{font-size:clamp(40px,5.7vw,65px);letter-spacing:-.05em;line-height:1.07;margin:9px 0 12px}.zhc2-hero p{color:var(--muted);max-width:740px;font-size:19px;margin:0 0 20px}
        .zhc2-actions{display:flex;gap:12px;align-items:center;flex-wrap:wrap}.zhc2-primary,.zhc2-secondary{border-radius:999px;display:inline-flex;min-height:44px;justify-content:center;align-items:center;padding:10px 19px;font-weight:750!important;border:1px solid #d6dbee;background:#fff;color:var(--blue)!important;text-decoration:none!important}.zhc2-primary{background:var(--blue);color:white!important;border-color:var(--blue)}
        .zhc2-main{display:grid;grid-template-columns:230px minmax(0,1fr);gap:38px;padding-block:38px 64px}.zhc2-side{border-right:1px solid var(--line);padding-right:20px}.zhc2-side h2{font-size:14px;margin:0 0 12px;color:var(--muted);text-transform:uppercase;letter-spacing:.06em}
        .zhc2-side button,.zhc2-side a{display:block;width:100%;padding:9px 10px;border:0;border-radius:8px;text-align:left;background:transparent;font-size:14px;cursor:pointer;font-weight:650;margin-bottom:3px;color:var(--ink)}.zhc2-side button[aria-pressed=true]{background:#eeefff;color:var(--blue)}.zhc2-side button:hover,.zhc2-side a:hover{background:var(--soft)}.zhc2-side nav{padding-bottom:18px;margin-bottom:20px;border-bottom:1px solid var(--line)}
        .zhc2-content{min-width:0}.zhc2-content h2{font-size:28px;line-height:1.2;letter-spacing:-.035em;margin:0 0 14px}.zhc2-content label{display:block;font-size:14px;font-weight:700;margin:0 0 7px}.zhc2-search{display:flex;gap:8px;align-items:center;border:1px solid #cfd5e2;border-radius:12px;padding:4px 6px 4px 14px;background:white}.zhc2-search:focus-within{border-color:var(--blue);box-shadow:0 0 0 3px #3823ee18}.zhc2-search input{width:100%;padding:11px 0;outline:0!important;border:0;background:transparent;min-width:0}.zhc2-search button{border:0;background:var(--soft);color:var(--blue);border-radius:7px;padding:7px 9px;cursor:pointer;font-size:13px;font-weight:750}
        .zhc2-quick{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:11px;margin:20px 0}.zhc2-quick a{color:var(--ink);border:1px solid var(--line);border-radius:12px;padding:13px;min-width:0;text-decoration:none}.zhc2-quick a:hover{border-color:#8a7df8;background:#fafaff}.zhc2-quick strong{display:block;font-size:14px}.zhc2-quick span{font-size:12px;color:var(--muted)}
        .zhc2-tabs{display:none;flex-wrap:wrap;gap:7px;margin:17px 0}.zhc2-tabs button{border:1px solid var(--line);background:white;font-size:13px;font-weight:650;cursor:pointer;border-radius:999px;padding:7px 11px}.zhc2-tabs button[aria-pressed=true]{color:var(--blue);background:#eeefff;border-color:#a7a0fc}
        .zhc2-count{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:18px 0 10px;color:var(--muted);font-size:13px}.zhc2-linkbutton{background:none;border:0;color:var(--blue)!important;font-weight:750;cursor:pointer;text-decoration:underline;padding:3px}
        .zhc2-article{border:1px solid var(--line);border-radius:12px;overflow:hidden;margin:9px 0;background:white}.zhc2-article summary{display:flex;align-items:center;justify-content:space-between;gap:15px;padding:15px 17px;cursor:pointer;font-weight:750;list-style:none}.zhc2-article summary::-webkit-details-marker{display:none}.zhc2-article summary:hover{background:#f8f9fc}.zhc2-article summary::after{content:'+';font-weight:600;color:var(--blue);font-size:22px;flex:none}.zhc2-article[open] summary::after{content:'−'}.zhc2-article[open] summary{background:#f1f2ff}.zhc2-topic{display:block;text-transform:uppercase;letter-spacing:.055em;font-size:10px;color:var(--blue);font-weight:800;margin-bottom:4px}
        .zhc2-answer{padding:0 17px 18px}.zhc2-answer p{color:var(--muted);margin:13px 0 9px;line-height:1.65}.zhc2-answer a{font-size:14px;font-weight:750;text-decoration:underline;text-underline-offset:3px}
        .zhc2-empty{border:1px dashed #cdd4e5;border-radius:12px;padding:24px;color:var(--muted);text-align:center}.zhc2-support{display:flex;align-items:center;justify-content:space-between;gap:18px;background:#eef0ff;padding:22px;border-radius:14px;margin-top:26px}.zhc2-support h3{margin:0 0 4px;font-size:19px}.zhc2-support p{margin:0;color:var(--muted);font-size:14px}.zhc2-support .zhc2-primary{flex-shrink:0}
        .zhc2-footer{border-top:1px solid var(--line);padding:24px 0;color:var(--muted);font-size:13px}.zhc2-footer .zhc2-wrap{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}.zhc2-footer nav{display:flex;gap:14px;flex-wrap:wrap}
        @media(max-width:900px){.zhc2-main{display:block;padding-block:26px 48px}.zhc2-side{display:none}.zhc2-tabs{display:flex}}@media(max-width:570px){.zhc2-wrap{padding:0 18px}.zhc2-hero{padding:27px 0 30px}.zhc2-hero p{font-size:16px}.zhc2-main{padding-block:25px 42px}.zhc2-quick{grid-template-columns:1fr}.zhc2-support{flex-direction:column;align-items:flex-start}}
      `}</style>
      <section className="zhc2-hero">
        <div className="zhc2-wrap">
          <nav className="zhc2-crumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span aria-current="page">Help Center</span></nav>
          <div className="zhc2-kicker">ZapDocs support</div>
          <h1>Help Center</h1>
          <p>Find answers about account access, pricing, loan document preparation, payment schedules, and supported ZapDocs workflows.</p>
          <div className="zhc2-actions"><a className="zhc2-primary" href="/demo">Request beta access</a><a className="zhc2-secondary" href="/app">Open ZapDocs</a></div>
        </div>
      </section>
      <main className="zhc2-wrap zhc2-main">
        <aside className="zhc2-side">
          <h2>Help topics</h2>
          <nav aria-label="Help topic filters">{TOPICS.map(value => <button type="button" key={value} aria-pressed={topic===value} onClick={()=>chooseTopic(value)}>{value}</button>)}</nav>
          <h2>Resources</h2>
          <a href="/pricing">Pricing & plan availability</a>
          <a href="/supported-states">Supported states</a>
          <a href="/product-guide">Product guide</a>
          <a href="/sample-documents">Sample documents</a>
          <a href="/contact-support">Contact support</a>
        </aside>
        <section className="zhc2-content" aria-labelledby="zhc2-kb">
          <h2 id="zhc2-kb">How can we help?</h2>
          <label htmlFor="zhc2-search">Search the help center</label>
          <div className="zhc2-search">
            <input id="zhc2-search" type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Try beta, payment schedule, MLDS or AI prelim"/>
            {query && <button type="button" onClick={()=>setQuery("")}>Clear</button>}
          </div>
          {!query && topic === "All topics" && <div className="zhc2-quick" aria-label="Popular resources">
            <a href="/pricing"><strong>Pricing & plans</strong><span>Compare current availability</span></a>
            <a href="/california-mlds-generator"><strong>California MLDS</strong><span>RE 882 and RE 885</span></a>
            <a href="/ai-preliminary-title-report-extraction"><strong>Smart Prelim Import</strong><span>Review-first AI extraction</span></a>
          </div>}
          <div className="zhc2-tabs" role="group" aria-label="Filter help topics">{TOPICS.map(value=><button type="button" key={value} aria-pressed={topic===value} onClick={()=>chooseTopic(value)}>{value}</button>)}</div>
          <div className="zhc2-count"><span role="status">{results.length} {results.length===1?"article":"articles"} found{topic==="All topics"?"":` in ${topic}`}</span>{(query||topic!=="All topics")&&<button className="zhc2-linkbutton" type="button" onClick={clear}>Reset filters</button>}</div>
          {results.length===0 && <div className="zhc2-empty">No matching articles. Try another search or <button className="zhc2-linkbutton" type="button" onClick={clear}>show all topics</button>.</div>}
          {results.map(article=><details className="zhc2-article" key={article.id}>
            <summary><span><span className="zhc2-topic">{article.topic}</span>{article.q}</span></summary>
            <div className="zhc2-answer"><p>{article.a}</p>{article.link&&<a href={article.link[1]}>{article.link[0]}</a>}</div>
          </details>)}
          <section className="zhc2-support">
            <div><h3>Still need help?</h3><p>Share the issue, document type and relevant error using fictional or redacted information. Do not include confidential loan data or account credentials.</p></div>
            <a className="zhc2-primary" href="/contact-support">Contact support</a>
          </section>
        </section>
      </main>
      <footer className="zhc2-footer"><div className="zhc2-wrap"><span>© {new Date().getFullYear()} ZapDocs</span><nav aria-label="Legal and support"><a href="/pricing">Pricing</a><a href="/security">Security</a><a href="/terms">Terms</a><a href="/privacy">Privacy</a><a href="/accessibility">Accessibility</a></nav></div></footer>
    </div>
  </>;
}
