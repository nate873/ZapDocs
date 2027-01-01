import {Samples} from "./Samples"
import { STATES } from "./coverage"
import {StateShape,CoverageMap} from "./StateArt"
import { Preview, TileIcon } from "./Marketing"
import { Files, ScanText, Search, Users, FileCheck, MapPin, ArrowRight, Check, CheckCircle2, ChevronRight, ShieldCheck } from "lucide-react"
import React, { useEffect, useState } from "react";
import { SITE_ORIGIN, canonicalUrl, brandTitle, pageDescription, useSiteSeo } from "./SiteSeo.js";
import "./PublicResources.css";

// Public marketing content only. Availability reflects the supplied product coverage;
// transaction eligibility and workspace access still depend on the applicable plan.
const FEATURES = [
  { path: "/document-generation", name: "Document generation", category: "Prepare", description: "Prepare available state-specific document drafts from one saved loan record, rather than re-entering the deal in every file." },
  { path: "/ai-preliminary-title-report-extraction", name: "Smart Prelim Import", category: "Import", description: "Review suggested property and title-order information extracted from a supported preliminary title report PDF before importing selected fields." },
  { path: "/features/document-preview", name: "Loan terms and document previews", category: "Review", description: "Review entered terms and estimated payments, and preview rendered documents for eligible workspace access." },
  { path: "/features/saved-profiles", name: "Saved profiles", category: "Reuse", description: "Save reusable participant details and apply them to a new loan record, then verify the information for that deal." },
  { path: "/california-mlds-generator", name: "California MLDS generator", category: "Disclose", description: "Prepare available editable RE 882 or RE 885 PDFs from saved California loan details for eligible standalone-document access." },
  { path: "/supported-states", name: "State-specific document coverage", category: "Select", description: "Compare available document workflows in California, Florida, Georgia, Tennessee and Texas." },
];

const FEATURE_DETAILS = {
  "/features/document-preview": {
    name: "Loan terms and document previews",
    title: "Preview Private Lending Loan Documents",
    description: "Review entered loan terms, payment estimates and eligible rendered document previews before generating private lending loan documents with ZapDocs.",
    intro: "ZapDocs offers two review workflows: a loan-terms preview and, for eligible workspace access, a rendered PDF preview from saved loan data and a supported document template.",
    tiles: [
      ["Preview entered terms", "Check principal, borrower and lender details, payment dates, maturity and entered amounts before generation."],
      ["Review estimated payments", "Use the informational schedule and compare estimates against the agreed terms. It does not verify legal compliance or the final payoff."],
      ["Open the rendered document", "Save the loan first. Eligible users can request a PDF preview of the available document or package. Confirm supported document selection before relying on the preview."],
    ],
    sample: [["Loan amount", "$450,000"], ["Annual interest", "10.50%"], ["Term", "12 months"], ["Security", "Deed of trust"], ["Review status", "Verify against agreed terms"]],
    links: ["/document-generation", "/sample-documents", "/pricing"],
  },
  "/features/saved-profiles": {
    name: "Saved profiles",
    title: "Reusable Lender and Brokerage Profiles",
    description: "Learn how saved profiles in ZapDocs let private lenders reuse participant details across loan records and review those details for each transaction.",
    intro: "ZapDocs lets workspace users save reusable profile details from a loan record and load the selected profile into a different loan. Review the loaded fields and save the loan to persist them.",
    tiles: [
      ["Save a profile", "Choose the appropriate profile category and name, then save the available participant fields for future loans."],
      ["Apply to a loan", "Select the relevant saved profile to load its available fields into the current loan record."],
      ["Verify and save", "Confirm names, addresses, roles and transaction-specific information before saving the loan. Deleting a profile does not update existing loan records."],
    ],
    sample: [["Profile name", "Example lender"], ["Category", "Lender"], ["Participant", "Example Lender LLC"], ["Source", "Saved profile"], ["Review status", "Confirm before saving"]],
    links: ["/team-workspace", "/loan-workflow", "/private-lenders"],
  },
};

// These are fictional FIELD examples, not generated legal documents.
// No signing blocks, operative legal clauses or unverified download links.
// Add a real sanitized PDF only after reviewing and supplying it.
const DOCUMENTS = [
  { slug: "promissory-note", name: "Promissory note", summary: "Explore loan terms commonly reviewed in an available secured note draft.", codes: ["CA","FL","GA","TN","TX"], fields: [["Borrower", "Example Borrower LLC"],["Lender", "Example Lender LLC"],["Principal", "$450,000"],["Annual interest", "10.50%"],["Loan term", "12 months"]], review: ["Verify names and signing capacity.", "Compare entered loan terms and the payment schedule.", "Check the applicable state package and any special provisions."], links: ["/hard-money-loan-document-software","/features/document-preview"] },
  { slug: "deed-of-trust", name: "Deed of trust", summary: "Review collateral, borrower and trustee information used in available deed-of-trust workflows.", codes: ["CA","TN","TX"], fields: [["Borrower", "Example Borrower LLC"],["Beneficiary", "Example Lender LLC"],["Trustee", "Example Trustee"],["Property", "Fictional investment property"],["Legal description", "Verify from source documents"]], review: ["Confirm the property description and transaction parties.", "Independently verify trustee information and intended lien arrangements.", "Review the state-specific draft with qualified professionals."], links: ["/california-loan-documents","/tennessee-loan-documents","/texas-loan-documents"] },
  { slug: "mortgage", name: "Mortgage", summary: "Explore the Florida mortgage workflow and collateral information to verify before closing.", codes: ["FL"], fields: [["Mortgagor", "Example Borrower LLC"],["Mortgagee", "Example Lender LLC"],["Secured property", "Fictional Florida property"],["Principal", "$450,000"],["Collateral description", "Verify from source documents"]], review: ["Review borrower, lender and collateral facts.", "Compare the mortgage draft with the approved note terms.", "Obtain qualified review of transaction-specific requirements."], links: ["/florida-loan-documents","/business-purpose-loan-documents"] },
  { slug: "security-deed", name: "Security deed", summary: "Explore the available Georgia security-deed package and the property and party data used in it.", codes: ["GA"], fields: [["Borrower", "Example Borrower LLC"],["Lender", "Example Lender LLC"],["Property", "Fictional Georgia property"],["Principal", "$450,000"],["Legal description", "Verify from source documents"]], review: ["Check the property identification and legal description.", "Verify parties, capacities and financing terms.", "Have the Georgia package reviewed before closing."], links: ["/georgia-loan-documents","/business-purpose-loan-documents"] },
  { slug: "guaranty", name: "Guaranty", summary: "Explore the guarantor information used in the available Florida, Tennessee, Texas and Georgia combined workflows.", codes: ["FL","TN","TX","GA"], fields: [["Borrower", "Example Borrower LLC"],["Guarantor", "Example Guarantor"],["Lender", "Example Lender LLC"],["Related loan", "Fictional package"],["Scope", "Review negotiated guaranty terms"]], review: ["Verify who is intended to guarantee the loan.", "Review the actual scope and any transaction-specific limitations.", "Confirm the applicable state package and qualified legal review."], links: ["/texas-loan-documents","/georgia-loan-documents"] },
  { slug: "loan-and-security-agreement", name: "Loan and security agreement", summary: "Review party and loan information for the available Florida, Tennessee, Texas and Georgia package components.", codes: ["FL","TN","TX","GA"], fields: [["Borrower", "Example Borrower LLC"],["Lender", "Example Lender LLC"],["Loan amount", "$450,000"],["Collateral", "Fictional investment property"],["Special terms", "Review separately"]], review: ["Confirm the financing terms and collateral facts.", "Check against the note and security instrument.", "Identify extra agreements or negotiated provisions requiring qualified review."], links: ["/texas-loan-documents","/georgia-loan-documents"] },
  { slug: "lender-disclosure", name: "Lender disclosure", summary: "Prepare a separate disclosure from the approved California or Florida lender record. Confirm access and form applicability before release.", codes: ["CA","FL"], fields: [["Lender","Example Capital LLC"],["Loan","Sample 001"],["Principal","$240,000"]], review: ["Match each investor to the approved allocation.", "Check addresses and fees against the source instructions.", "Confirm the correct recipient and obtain professional review separately from borrower disclosures."], links: ["/investor-documents","/broker-workflows"] },
  { slug: "servicing-agreement", name: "Servicing agreement", summary: "Explore servicing agreement preparation for California and Florida, subject to workspace access.", codes: ["CA","FL"], fields: [["Lender", "Example Lender LLC"],["Servicer", "Example Servicer"],["Related loan", "Fictional loan record"],["Servicing instructions", "Verify agreed information"],["Access", "Eligible workspace access"]], review: ["Verify parties and agreed servicing information.", "Review fees and responsibilities in the actual draft.", "Confirm plan access and obtain appropriate review."], links: ["/california-loan-documents","/florida-loan-documents","/servicing-teams"] },
];

const META = {
  "/features": { name: "Features", title: "Private Lending Loan Document Software Features", description: "Explore ZapDocs document generation, AI preliminary title report import, document previews, saved profiles, California MLDS tools and state coverage." },
  "/supported-states": { name: "State coverage", title: "Supported States for Private Lending Loan Documents", description: "Compare state-specific loan documents in California, Florida, Georgia, Tennessee and Texas. Check import, package and standalone options by state." },
  "/sample-documents": { name: "Sample document library", title: "Private Lending Sample Loan Document Library", description: "Explore fictional field examples for loan notes, deeds of trust, mortgages, security deeds, guaranties and related ZapDocs document workflows." },
  ...FEATURE_DETAILS,
  ...Object.fromEntries(DOCUMENTS.map(doc => ["/documents/" + doc.slug, {
    name: doc.name,
    title: doc.name + " Example for Private Lenders",
    description: doc.summary + " Explore a fictional field preview and supported state workflows in ZapDocs.",
  }])),
};

export const RESOURCE_PAGE_PATHS = Object.freeze(Object.keys(META));

export function resourceRoute(pathname = typeof window === "undefined" ? "/" : window.location.pathname) {
  const path = String(pathname || "/").replace(/\/+$/, "") || "/";
  return Object.prototype.hasOwnProperty.call(META, path) ? path : null;
}

const EXTRA_LABELS = {
  "/platform": "Product overview",
  "/document-generation": "Document generation",
  "/ai-preliminary-title-report-extraction": "Smart Prelim Import",
  "/california-mlds-generator": "California MLDS generator",
  "/pricing": "View pricing",
  "/demo": "Book a demo",
  "/team-workspace": "Team workspace",
  "/loan-workflow": "Loan workflow",
  "/private-lenders": "Software for private lenders",
  "/hard-money-loan-document-software": "Hard money loan document software",
  "/business-purpose-loan-documents": "Business-purpose loan documents",
  "/servicing-teams": "Servicing team workflows",
  ...Object.fromEntries(STATES.map(state => [state.path, state.name + " loan documents"])),
};

function nameFor(path) { return META[path]?.name || EXTRA_LABELS[path]; }
function stateFor(code) { return STATES.find(state => state.code === code); }

function useResourceSeo(path, page, parent) {
  const title = brandTitle(page?.title || "ZapDocs");
  const description = pageDescription(page?.description || "");
  const canonical = page ? canonicalUrl(path) : null;
  const breadcrumbs = [
    { name: "Home", url: "/" },
    ...(parent ? [{ name: nameFor(parent), url: parent }] : []),
    ...(page ? [{ name: page.name, url: path }] : []),
  ];
  const schemaJson = page ? JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["/features", "/supported-states", "/sample-documents"].includes(path) ? "CollectionPage" : "WebPage",
        "@id": canonical + "#webpage",
        url: canonical,
        name: title,
        description,
        inLanguage: "en-US",
        isPartOf: { "@id": SITE_ORIGIN + "/#website" },
        publisher: { "@id": SITE_ORIGIN + "/#organization" },
        breadcrumb: { "@id": canonical + "#breadcrumb" },
      },
      {
        "@type": "BreadcrumbList",
        "@id": canonical + "#breadcrumb",
        itemListElement: breadcrumbs.map(({name, url}, i) => ({
          "@type": "ListItem", position: i + 1, name, item: canonicalUrl(url),
        })),
      },
    ],
  }) : "";
  useSiteSeo({ enabled: Boolean(page), title, description, canonical, schemaJson });
}

function Breadcrumbs({page, parent}) {
  return <nav className="zpr-breadcrumb" aria-label="Breadcrumb">
    <a href="/">Home</a><span aria-hidden="true">/</span>
    {parent && <><a href={parent}>{nameFor(parent)}</a><span aria-hidden="true">/</span></>}
    <span aria-current="page">{page.name}</span>
  </nav>;
}

function ResourceHero({ page, parent, heading, children, aside, actions }) {
  return <section className="zpr-hero">
    <div className="zpr-wrap">
      <Breadcrumbs page={page} parent={parent} />
      <div className={"zpr-hero-grid" + (aside ? "" : " zpr-hero-simple")}>
        <div>
          <h1>{heading}</h1>
          <p className="zpr-lead">{children}</p>
          <div className="zpr-actions">{actions || <><a className="zpr-button primary" href="/demo">Book a demo</a><a className="zpr-button secondary" href="/pricing">View pricing</a></>}</div>
        </div>
        {aside}
      </div>
    </div>
  </section>;
}

function Related({paths}) {
  const unique = [...new Set(paths)].filter(path => nameFor(path));
  return <nav className="zpr-related" aria-label="Related resources">
    {unique.map(path => <a href={path} key={path}>{nameFor(path)} <span aria-hidden="true">→</span></a>)}
  </nav>;
}

function ReviewNote({children}) {
  return <div className="zpr-note"><strong>Review before use</strong><p>{children || "ZapDocs prepares document drafts. Coverage depends on the transaction, plan and applicable template. Obtain qualified professional review before using any generated document."}</p></div>;
}

function FieldPreview({title, fields}) {
  return <figure className="zpr-preview">
    <figcaption><span>Fictional field illustration</span><span className="zpr-sample-tag">SAMPLE</span></figcaption>
    <h2>{title}</h2>
    <dl>{fields.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <p>Illustrative data only. Not a generated document, editable legal template or agreement for signature.</p>
  </figure>;
}

function Features({page}) {
  return <>
    <ResourceHero page={page} heading="One workspace. Every step of document preparation."
      aside={<FieldPreview title="Investment property loan" fields={[["Loan amount","$450,000"],["Annual rate","10.50%"],["State","California"],["Document workflow","Prepare and review"]]} />}>
      Explore the tools ZapDocs offers for private lenders: reusable loan records, state-specific generation, AI-assisted title report data entry and document review.
    </ResourceHero>
    <section className="zpr-wrap zpr-section">
      <div className="feature-visual"><div><h2>Explore ZapDocs features</h2><p>Start in the loan portfolio. Open a saved record or create a new loan, then select the property state to see the relevant document workflow.</p><a className="zpr-link" href="/loan-workflow">Explore loan management →</a></div><Preview lazy/></div>
      <div className="zpr-grid">{FEATURES.map((feature,i)=>
        <article className="zpr-card" key={feature.path}>
          <TileIcon icon={[Files,ScanText,Search,Users,FileCheck,MapPin][i]}/>
          <p className="zpr-category">{feature.category}</p><h3>{feature.name}</h3><p>{feature.description}</p>
          <a className="zpr-link" href={feature.path}>Explore {feature.name.toLowerCase()} <span aria-hidden="true">→</span></a>
        </article>
      )}</div>
    </section>
    <section className="zpr-band"><div className="zpr-wrap zpr-section">
      <h2>From deal information to closing drafts</h2>
      <div className="zpr-grid three">
        {[
          ["Enter or import", "Start with a saved or fictional loan record. Import selected data from a supported prelim PDF after verifying the source."],
          ["Generate", "Select an available state-specific package and review the entered terms. Saved profiles can help reduce repeated information entry."],
          ["Review", "Check the draft documents against the deal information and obtain any necessary qualified professional review before closing."],
        ].map(([heading,body])=><article className="zpr-card" key={heading}><TileIcon/><h3>{heading}</h3><p>{body}</p></article>)}
      </div>
      <Related paths={["/supported-states","/sample-documents","/platform"]}/>
    </div></section>
    <div className="zpr-wrap zpr-section"><ReviewNote/></div>
  </>;
}

function FeatureDetail({page}) {
  return <>
    <ResourceHero page={page} parent="/features" heading={page.name} aside={<Preview detail/>}>{page.intro}</ResourceHero>
    <section className="zpr-wrap zpr-section"><FieldPreview title={page.name} fields={page.sample}/><h2>How it works</h2><div className="zpr-grid three">
      {page.tiles.map(([heading,body])=><article className="zpr-card" key={heading}><h3>{heading}</h3><p>{body}</p></article>)}
    </div><ReviewNote/><Related paths={["/features",...page.links]}/></section>
  </>;
}

// State silhouettes and the coverage map are embedded in PublicResources.css.
// Generalized geographic boundaries: U.S. Census Bureau, 2024 Cartographic Boundary Files (20m).
function CoverageCheck({children}) {
  return <span className="zpr-sc-check"><CheckCircle2 size={16} aria-hidden="true"/><span>{children}</span></span>;
}

function StateCoverageCard({state}) {
  return (
    <article className="zpr-sc-card" data-state={state.code}>
      <a className="zpr-sc-card-visual" href={state.path} aria-label={`Explore ${state.name} loan documents`}>
        <span className="zpr-sc-state-badge">{state.code}</span>
        <span className="zpr-sc-available"><span aria-hidden="true"/>Available</span>
        <span className="zpr-sc-state-art" aria-hidden="true"><StateShape code={state.code}/></span>
        <span className="zpr-sc-visual-arrow" aria-hidden="true"><ArrowRight size={19}/></span>
      </a>
      <div className="zpr-sc-card-body">
        <h3><a href={state.path}>{state.name}</a></h3>
        <p className="zpr-sc-instrument"><ShieldCheck size={16} aria-hidden="true"/>{state.instrument}</p>
        <div className="zpr-sc-card-rule"/>
        <ul className="zpr-sc-doc-list" aria-label={`${state.name} document workflows`}>
          {state.docs.map(doc => <li key={doc}><Check size={16} aria-hidden="true"/><span>{doc}</span></li>)}
        </ul>
        <p className="zpr-sc-prelim"><ScanText size={17} aria-hidden="true"/>Smart Prelim Import</p>
        <a className="zpr-sc-card-link" href={state.path}>Explore {state.name} <ArrowRight size={17} aria-hidden="true"/></a>
      </div>
    </article>
  );
}

function StateCoverage({page}) {
  return (
    <div className="zpr-state-page">
      <section className="zpr-sc-hero">
        <div className="zpr-wrap">
          <Breadcrumbs page={page}/>
          <div className="zpr-sc-hero-grid">
            <div className="zpr-sc-hero-copy">
              <div className="zpr-sc-hero-label"><MapPin size={16} aria-hidden="true"/>{STATES.length} supported states</div>
              <h1>State-specific loan documents for <span>private lenders.</span></h1>
              <p className="zpr-lead">Prepare loan document packages in California, Florida, Georgia, Tennessee and Texas. California and Florida also offer separate servicing agreements and lender disclosures.</p>
              <div className="zpr-actions">
                <a className="zpr-button primary" href="#state-packages">Explore supported states <ArrowRight size={17} aria-hidden="true"/></a>
                <a className="zpr-button secondary" href="/demo">Book a demo</a>
              </div>
            </div>
            <div className="zpr-sc-map-panel">
              <div className="zpr-sc-map-header"><div><h2>Where ZapDocs is available</h2><p>Document coverage in five U.S. states</p></div><MapPin size={24} aria-hidden="true"/></div>
              <CoverageMap/>
              <div className="zpr-sc-map-legend"><span><i className="zpr-sc-legend-supported"/>Supported</span><span><i className="zpr-sc-legend-other"/>Not currently listed</span></div>
              <div className="zpr-sc-map-states" aria-label="Supported state document pages">
                {STATES.map(state => <a key={state.code} href={state.path} title={state.name}>{state.code}<ChevronRight size={12} aria-hidden="true"/></a>)}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="zpr-wrap coverage-note">Product coverage spans five states. Confirm availability for your account and transaction. This workspace version offers direct Smart Prelim draft creation for CA, FL and TN, and separate lender disclosure and servicing downloads for CA and FL.</div>
      <section className="zpr-wrap zpr-section zpr-sc-shared" aria-labelledby="shared-coverage-heading">
        <div className="zpr-sc-heading-row"><h2 id="shared-coverage-heading">Core loan document tools</h2><span className="zpr-sc-all-states"><CheckCircle2 size={17} aria-hidden="true"/>Availability varies by state</span></div>
        <div className="zpr-sc-shared-grid">
          <article><span className="zpr-sc-feature-icon"><ScanText size={23} aria-hidden="true"/></span><div><h3>Smart Prelim Import</h3><p>Extract and review information from supported preliminary title report PDFs before importing it into a loan.</p><a href="/ai-preliminary-title-report-extraction">Explore Smart Prelim Import <ArrowRight size={15} aria-hidden="true"/></a></div></article>
          <article><span className="zpr-sc-feature-icon"><Files size={23} aria-hidden="true"/></span><div><h3>Servicing agreements</h3><p>Prepare servicing agreement drafts using saved loan, lender and servicer information.</p><a href="/documents/servicing-agreement">Explore servicing agreements <ArrowRight size={15} aria-hidden="true"/></a></div></article>
          <article><span className="zpr-sc-feature-icon"><FileCheck size={23} aria-hidden="true"/></span><div><h3>Lender disclosures</h3><p>Generate available lender disclosure drafts alongside the relevant state document workflow.</p><a href="/document-generation">Explore document generation <ArrowRight size={15} aria-hidden="true"/></a></div></article>
        </div>
      </section>

      <section className="zpr-sc-packages zpr-band" id="state-packages">
        <div className="zpr-wrap zpr-section">
          <div className="zpr-sc-heading-row"><div><h2>Document packages by state</h2><p className="zpr-sc-section-intro">Choose a state to explore its security instrument and available loan documents.</p></div><a className="zpr-sc-inline-link" href="#coverage">Compare all states <ArrowRight size={16} aria-hidden="true"/></a></div>
          <div className="zpr-sc-card-grid">{STATES.map(state => <StateCoverageCard key={state.code} state={state}/>)}</div>
          <div className="zpr-sc-contact"><div><h3>Need documents for another state?</h3><p>Contact us to ask about coverage for your lending market.</p></div><a href="/contact" className="zpr-button secondary">Contact ZapDocs <ArrowRight size={16} aria-hidden="true"/></a></div>
        </div>
      </section>

      <section className="zpr-wrap zpr-section zpr-sc-comparison" id="coverage">
        <h2>Compare state coverage</h2>
        <p className="zpr-sc-section-intro">Standalone downloads depend on the state and workspace access.</p>
        <div className="zpr-table-scroll zpr-sc-table-shell" role="region" aria-label="State coverage comparison" tabIndex={0}>
          <table className="zpr-table zpr-sc-table">
            <thead><tr><th scope="col">State</th><th scope="col">Security instrument</th><th scope="col">Smart Prelim Import</th><th scope="col">Servicing agreement</th><th scope="col">Lender disclosures</th><th scope="col">CA MLDS RE 882 / 885</th></tr></thead>
            <tbody>{STATES.map(state => <tr key={state.code}>
              <th scope="row"><a className="zpr-sc-table-state" href={state.path}><span className="zpr-state-code">{state.code}</span>{state.name}</a></th>
              <td>{state.instrument}</td>
              <td>{state.prelim ? <CoverageCheck>Available</CoverageCheck> : <span>Not listed</span>}</td>
              <td>{state.docs.includes("Servicing agreement")?<CoverageCheck>Available</CoverageCheck> :"Unavailable"}</td>
              <td>{state.docs.includes("Servicing agreement")?<CoverageCheck>Available</CoverageCheck> :"Unavailable"}</td>
              <td>{state.code === "CA" ? <a className="zpr-sc-inline-link" href="/california-mlds-generator"><CoverageCheck>Available</CoverageCheck></a> : <span className="zpr-sc-na">Not applicable</span>}</td>
            </tr>)}</tbody>
          </table>
        </div>
        <ReviewNote>ZapDocs prepares document drafts. Coverage reflects available workflows; plan access, transaction eligibility and applicable templates may affect individual document generation. Obtain qualified professional review before using generated documents.</ReviewNote>
        <Related paths={["/features","/sample-documents","/california-mlds-generator","/ai-preliminary-title-report-extraction"]}/>
      </section>
    </div>
  );
}

function DocumentLibrary({page}) {
  const [state, setState] = useState("all");
  const [query, setQuery] = useState("");
  const results = DOCUMENTS.filter(doc=>(state==="all"||doc.codes.includes(state)) &&
    (doc.name+" "+doc.summary).toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <ResourceHero page={page} heading="Explore sample loan documents."
      actions={<><a className="zpr-button primary" href="#document-library">Browse documents</a><a className="zpr-button secondary" href="/supported-states">Compare state coverage</a></>}
      aside={<FieldPreview title="Promissory note · illustration" fields={DOCUMENTS[0].fields}/>}>
      Browse fictional samples and document preparation workflows for private lending. Learn what information to review and which states offer the related workflow.
    </ResourceHero>
    <section className="zpr-wrap zpr-section" id="document-library">
      <h2>Browse document examples</h2>
      <p className="zpr-muted">These examples explain document fields. They are not downloadable agreements or actual generated ZapDocs documents.</p>
      <div className="zpr-filters">
        <label>Search documents<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="e.g. promissory note"/></label>
        <label>State<select value={state} onChange={e=>setState(e.target.value)}><option value="all">All supported states</option>{STATES.map(item=><option key={item.code} value={item.code}>{item.name}</option>)}</select></label>
        <button type="button" className="zpr-button secondary" onClick={()=>{setQuery("");setState("all");}}>Reset filters</button>
      </div>
      {!query.trim()&&<Samples state={state}/>}
      <p className="zpr-results" aria-live="polite">{results.length} {results.length===1?"document":"documents"}</p>
      <div className="zpr-grid">{results.map(doc=><article className="zpr-card zpr-document-card" key={doc.slug}>
        <div className="zpr-document-thumbnail" aria-hidden="true"><div className="zpr-paper"><span>{doc.name}</span><i/><i/><i/><i/></div></div>
        <h3>{doc.name}</h3><p>{doc.summary}</p><p className="zpr-state-pills">{doc.codes.map(code=><span key={code}>{code}</span>)}</p>
        <a className="zpr-link" href={"/documents/"+doc.slug}>View field example →</a>
      </article>)}</div>
      {!results.length && <p className="zpr-empty">No documents match these filters. Try another search or select all supported states.</p>}
      <section className="zpr-mls"><h3>Looking for California disclosure forms?</h3><p>Explore the separate editable MLDS RE 882 and RE 885 workflow.</p><a className="zpr-link" href="/california-mlds-generator">California MLDS generator →</a></section>
      <ReviewNote>All examples use fictional data and are for review only. Obtain qualified review of real loan documents before use.</ReviewNote>
    </section>
  </>;
}

function DocumentDetail({page,doc}) {
  return <>
    <ResourceHero page={page} parent="/sample-documents" heading={doc.name+" example"}
      aside={<FieldPreview title={doc.name} fields={doc.fields}/>}
      actions={<><a href="/sample-documents" className="zpr-button primary">Browse document library</a><a href="/demo" className="zpr-button secondary">Book a demo</a></>}>
      {doc.summary} The details shown are fictional illustrations, not a legally operative or generated document.
    </ResourceHero>
    <section className="zpr-wrap zpr-section">
      <Samples doc={doc.slug}/>
      <h2>Where this document workflow is available</h2>
      <div className="zpr-grid three">
        {doc.codes.map(code=>{const state=stateFor(code);return <article className="zpr-card" key={code}><p className="zpr-category">{code}</p><h3>{state.name}</h3><p>{state.note}</p><a className="zpr-link" href={state.path}>View {state.name} coverage →</a></article>;})}
      </div>
      <h2 className="zpr-spaced-heading">What to review before using the actual draft</h2>
      <ul className="zpr-review-list">{doc.review.map(text=><li key={text}>{text}</li>)}</ul>
      <ReviewNote>Sample pages show only part of a document. Use the appropriate actual document and obtain qualified professional review. No sample PDF download is represented here.</ReviewNote>
      <Related paths={["/sample-documents","/supported-states",...doc.links]}/>
    </section>
  </>;
}

export default function PublicResources({path}) {
  const recognized = resourceRoute(path);
  const page = recognized ? META[recognized] : null;
  const parent = recognized?.startsWith("/features/") ? "/features" :
    recognized?.startsWith("/documents/") ? "/sample-documents" : null;
  useResourceSeo(recognized,page,parent);
  useEffect(()=>{ if(recognized && !window.location.hash) window.scrollTo(0,0); },[recognized]);
  if(!page) return null;
  const doc = DOCUMENTS.find(item=>"/documents/"+item.slug===recognized);
  return <div className="zpr">
    <main id="zpr-main">
      {recognized==="/features"?<Features page={page}/>:
      recognized==="/supported-states"?<StateCoverage page={page}/>:
      recognized==="/sample-documents"?<DocumentLibrary page={page}/>:
      doc?<DocumentDetail page={page} doc={doc}/>:<FeatureDetail page={page}/>}
      <section className="zpr-final"><div className="zpr-wrap">
        <div><h2>See how ZapDocs fits your lending workflow.</h2><p>Explore available documents and pricing using a fictional loan during a product demonstration.</p></div>
        <a className="zpr-button primary" href="/demo">Book a demo</a>
      </div></section>
    </main>

  </div>;
}
