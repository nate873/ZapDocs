import { useEffect } from "react";
import Header from "./Header.jsx";
import { useSiteSeo } from "./SiteSeo.js";

const SITE = "https://zapdocs.app";
const CANONICAL = SITE + "/about";

const STATES = [
  { name: "California", document: "Deed of trust", href: "/california-loan-documents" },
  { name: "Florida", document: "Mortgage", href: "/florida-loan-documents" },
  { name: "Tennessee", document: "Deed of trust", href: "/tennessee-loan-documents" },
  { name: "Texas", document: "Deed of trust", href: "/texas-loan-documents" },
  { name: "Georgia", document: "Security deed", href: "/georgia-loan-documents" },
];

const FEATURES = [
  {
    label: "Document automation",
    title: "One loan record. Coordinated documents.",
    description: "Enter borrower, lender, property and financing information once to prepare available promissory notes, mortgages, deeds of trust, security deeds, guaranties and other closing package drafts. Reuse saved records when transaction details change.",
    link: "Explore document generation",
    href: "/document-generation",
  },
  {
    label: "Smart Prelim Import",
    title: "Reduce repetitive title-report data entry.",
    description: "Use AI-assisted extraction to suggest selected property details from a supported preliminary title report PDF, including address, APN, county and title order number. Confirm each value against the source before importing it into an eligible loan draft.",
    link: "Explore AI prelim extraction",
    href: "/ai-preliminary-title-report-extraction",
  },
  {
    label: "California MLDS",
    title: "Prepare editable RE 882 and RE 885 drafts.",
    description: "Eligible California workflows can populate available information into separate editable Mortgage Loan Disclosure Statement PDFs. The responsible professional must determine the appropriate form, complete missing fields and review the finished disclosure.",
    link: "Explore the MLDS generator",
    href: "/california-mlds-generator",
  },
];

const SEO_SCHEMA = JSON.stringify({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "AboutPage",
      "@id": CANONICAL + "#webpage",
      name: "About ZapDocs",
      description: "Loan document automation software for private lenders, hard money lenders and mortgage brokers.",
      url: CANONICAL,
      inLanguage: "en-US",
      isPartOf: { "@id": SITE + "/#website" },
      about: { "@id": SITE + "/#organization" },
      publisher: { "@id": SITE + "/#organization" },
      breadcrumb: { "@id": CANONICAL + "#breadcrumb" },
    },
    {
      "@type": "BreadcrumbList",
      "@id": CANONICAL + "#breadcrumb",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE + "/" },
        { "@type": "ListItem", position: 2, name: "About ZapDocs", item: CANONICAL },
      ],
    },
  ],
});

export default function About() {
  useSiteSeo({
    title: "About ZapDocs | Private Lending Loan Document Software",
    description: "Learn how ZapDocs automates loan document preparation for private lenders and mortgage brokers with state-specific drafts, AI import and flexible pricing.",
    canonical: CANONICAL,
    schemaJson: SEO_SCHEMA,
  });

  useEffect(() => { window.scrollTo(0, 0); }, []);
  const navigate = path => () => window.location.assign(path);

  return (
    <>
      <Header
        onHome={navigate("/")}
        onLaunch={navigate("/app")}
        onPricing={navigate("/pricing")}
        onDemo={navigate("/demo")}
      />
      <div className="zad-about">
        <style>{`
          .zad-about{--ink:#101333;--blue:#3823ee;--muted:#535e73;--line:#e0e5ee;--soft:#f5f6fb;--navy:#121533;background:#fff;color:var(--ink);font-family:Inter,system-ui,sans-serif;line-height:1.65}
          .zad-about *{box-sizing:border-box}.zad-about a{color:var(--blue);text-decoration:none}.zad-about a:hover{text-decoration:underline}.zad-about :focus-visible{outline:3px solid #6587f5;outline-offset:4px}
          .zad-wrap{max-width:1220px;margin:auto;padding:0 28px}.zad-section{padding:64px 0}.zad-section+.zad-section{border-top:1px solid var(--line)}
          .zad-kicker{font-size:12px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--blue);margin-bottom:8px}
          .zad-about h1,.zad-about h2,.zad-about h3{line-height:1.14;letter-spacing:-.035em}.zad-about h1{font-size:clamp(39px,5.2vw,66px);letter-spacing:-.055em;margin:10px 0 20px}
          .zad-about h2{font-size:clamp(28px,3.2vw,43px);margin:0 0 18px}.zad-about h3{font-size:22px;margin:9px 0 10px}.zad-about p{margin:0 0 16px;color:var(--muted)}
          .zad-hero{padding:38px 0 60px;background:radial-gradient(ellipse at top right,#e6e8ff,transparent 72%),#f7f8fd;border-bottom:1px solid var(--line)}
          .zad-breadcrumb{display:flex;align-items:center;gap:9px;flex-wrap:wrap;font-size:13px;color:var(--muted);margin-bottom:32px}
          .zad-hero-grid{display:grid;grid-template-columns:minmax(0,1.32fr) minmax(0,.85fr);gap:50px;align-items:center}.zad-lead{font-size:19px;max-width:670px}
          .zad-actions{display:flex;align-items:center;flex-wrap:wrap;gap:12px;margin-top:25px}
          .zad-button{display:inline-flex;min-height:46px;align-items:center;justify-content:center;border:1px solid #d1d7e5;border-radius:999px;padding:10px 20px;color:var(--blue)!important;background:white;font-size:14px;font-weight:750;text-align:center;text-decoration:none!important}
          .zad-button.primary{color:white!important;background:var(--blue);border-color:var(--blue)}.zad-button:hover{filter:brightness(.97)}
          .zad-workflow{padding:25px;border:1px solid #dce0fa;border-radius:20px;background:#fff;box-shadow:0 16px 35px #26269a0b}.zad-workflow h2{font-size:23px;margin:0 0 16px}
          .zad-flow{display:grid;gap:11px;list-style:none;padding:0;margin:0}.zad-flow li{padding:13px 14px;background:var(--soft);border-radius:10px;display:grid;grid-template-columns:32px 1fr;gap:10px;align-items:start}
          .zad-flow span{font-weight:800;color:var(--blue);font-size:13px;padding-top:2px}.zad-flow strong{display:block;font-size:15px}.zad-flow p{font-size:13px;margin:2px 0 0;line-height:1.45}
          .zad-intro{max-width:780px}.zad-intro p{font-size:17px}
          .zad-two{display:grid;grid-template-columns:minmax(0,.85fr) minmax(0,1.15fr);gap:50px;align-items:start}.zad-two p:last-child{margin-bottom:0}
          .zad-audience{display:grid;gap:13px}.zad-audience article{border:1px solid var(--line);border-radius:12px;padding:16px 18px}.zad-audience h3{font-size:16px;letter-spacing:0;margin:0 0 5px}.zad-audience p{font-size:14px;margin:0}
          .zad-features{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:17px;margin-top:26px}.zad-feature{border:1px solid var(--line);padding:25px;border-radius:17px;display:flex;flex-direction:column;min-width:0}.zad-feature .zad-kicker{font-size:11px}.zad-feature h3{min-height:51px}.zad-feature p{flex:1;font-size:15px;line-height:1.6}.zad-feature a{font-size:14px;font-weight:750;margin-top:8px}
          .zad-states{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;margin:25px 0 14px}.zad-state{display:block;min-width:0;padding:17px 14px;border:1px solid var(--line);border-radius:12px;background:var(--soft);color:var(--ink)!important}.zad-state:hover{border-color:#a7a0fc;text-decoration:none!important}.zad-state strong{display:block;font-size:16px}.zad-state span{font-size:13px;color:var(--muted)}.zad-state .zad-state-link{display:block;color:var(--blue);margin-top:10px;font-size:12px;font-weight:750}
          .zad-note{font-size:13px!important;line-height:1.6;color:var(--muted)}.zad-inline{font-weight:750;font-size:14px}
          .zad-commercial{padding:30px;border:1px solid #dce1f0;border-radius:18px;background:#f7f8fd}.zad-commercial h3{font-size:24px;margin-top:0}.zad-commercial p{font-size:15px}.zad-principles{list-style:none;padding:0;margin:18px 0 0}.zad-principles li{position:relative;padding-left:25px;margin:10px 0;font-size:15px}.zad-principles li::before{content:'✓';position:absolute;left:0;color:var(--blue);font-weight:800}
          .zad-final{display:flex;align-items:center;justify-content:space-between;gap:25px;padding:32px 36px;border-radius:20px;background:var(--navy);color:#fff}.zad-final h2{font-size:clamp(25px,3vw,36px);margin:0 0 10px;color:#fff}.zad-final p{color:#d5d8eb;margin:0;max-width:620px}.zad-final .zad-actions{flex-shrink:0;margin:0}
          .zad-footer{border-top:1px solid var(--line);padding:24px 0;color:var(--muted);font-size:13px}.zad-footer>.zad-wrap{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap}.zad-footer nav{display:flex;gap:14px;flex-wrap:wrap}
          @media(max-width:950px){.zad-hero-grid,.zad-two{grid-template-columns:1fr;gap:28px}.zad-features{grid-template-columns:1fr}.zad-feature h3{min-height:0}.zad-states{grid-template-columns:repeat(3,minmax(0,1fr))}.zad-final{align-items:flex-start;flex-direction:column}}
          @media(max-width:570px){.zad-wrap{padding:0 18px}.zad-section{padding:40px 0}.zad-hero{padding:28px 0 38px}.zad-breadcrumb{margin-bottom:24px}.zad-lead{font-size:17px}.zad-workflow,.zad-feature,.zad-commercial{padding:20px}.zad-states{grid-template-columns:repeat(2,minmax(0,1fr))}.zad-final{padding:24px}.zad-final .zad-actions{flex-shrink:1}.zad-state{padding:14px 11px}}
        `}</style>
        <main id="about-main">
          <section className="zad-hero" aria-labelledby="zad-title">
            <div className="zad-wrap">
              <nav className="zad-breadcrumb" aria-label="Breadcrumb">
                <a href="/">Home</a><span aria-hidden="true">/</span><span aria-current="page">About ZapDocs</span>
              </nav>
              <div className="zad-hero-grid">
                <div>
                  <div className="zad-kicker">About ZapDocs</div>
                  <h1 id="zad-title">Simpler loan document preparation for private lenders.</h1>
                  <p className="zad-lead">ZapDocs is a loan document automation platform built for private real estate lenders, hard money lenders and mortgage brokers. We bring the information behind a loan into one structured workspace so professionals can prepare, review and regenerate available state-specific closing documents with less repetitive data entry.</p>
                  <div className="zad-actions">
                    <a href="/demo" className="zad-button primary">Request beta access</a>
                    <a href="/pricing" className="zad-button">Explore pricing</a>
                  </div>
                </div>
                <aside className="zad-workflow" aria-label="ZapDocs loan document workflow">
                  <h2>From loan terms to document drafts</h2>
                  <ol className="zad-flow">
                    <li><span>01</span><div><strong>Organize the transaction</strong><p>Enter borrowers, property, lender and loan information.</p></div></li>
                    <li><span>02</span><div><strong>Choose the state workflow</strong><p>Select available state-specific document drafts.</p></div></li>
                    <li><span>03</span><div><strong>Generate and review</strong><p>Download available files and review with qualified professionals.</p></div></li>
                  </ol>
                  <div className="zad-actions"><a href="/how-it-works" className="zad-inline">See how it works →</a></div>
                </aside>
              </div>
            </div>
          </section>

          <section className="zad-section">
            <div className="zad-wrap zad-two">
              <div>
                <div className="zad-kicker">Why ZapDocs exists</div>
                <h2>Built around real private lending workflows.</h2>
                <p>Private lending teams often enter the same borrower, collateral, lender and loan terms into several closing documents. When terms change, those details need to be updated consistently across the entire package.</p>
                <p>ZapDocs was built to simplify that process. Our focus is giving independent lenders and mortgage brokers an accessible way to organize loan information, prepare available document drafts and reduce repetitive administrative work while retaining control of the final review.</p>
              </div>
              <div className="zad-audience" aria-label="Who ZapDocs serves">
                <article><h3>Private and hard money lenders</h3><p>Organize private real estate transactions and prepare coordinated closing package drafts.</p></article>
                <article><h3>Mortgage brokers and loan originators</h3><p>Maintain loan records, prepare available lender documents and coordinate information with closing professionals.</p></article>
                <article><h3>Small and independent lending teams</h3><p>Use reusable records and available document workflows without rebuilding every file from scratch.</p></article>
              </div>
            </div>
          </section>

          <section className="zad-section">
            <div className="zad-wrap">
              <div className="zad-intro">
                <div className="zad-kicker">The platform</div>
                <h2>Focused on the work behind a private loan.</h2>
                <p>Use one saved transaction as the starting point for available document preparation tools, review and updates.</p>
              </div>
              <div className="zad-features">
                {FEATURES.map(feature => (
                  <article className="zad-feature" key={feature.href}>
                    <div className="zad-kicker">{feature.label}</div>
                    <h3>{feature.title}</h3>
                    <p>{feature.description}</p>
                    <a href={feature.href}>{feature.link} →</a>
                  </article>
                ))}
              </div>
              <p className="zad-note" style={{ marginTop: 16 }}>AI extraction is available for eligible California, Florida and Tennessee drafts where enabled. It assists data entry; it does not verify title, vesting, ownership or lien priority.</p>
            </div>
          </section>

          <section className="zad-section">
            <div className="zad-wrap">
              <div className="zad-intro">
                <div className="zad-kicker">State-specific workflows</div>
                <h2>Explore available loan document packages.</h2>
                <p>ZapDocs currently lists document preparation workflows in five states. Select a state to learn more about its available document types.</p>
              </div>
              <div className="zad-states">
                {STATES.map(state => (
                  <a className="zad-state" key={state.href} href={state.href}>
                    <strong>{state.name}</strong>
                    <span>{state.document}</span>
                    <span className="zad-state-link">View workflow →</span>
                  </a>
                ))}
              </div>
              <p className="zad-note">Document and feature availability varies by transaction, state, account access and plan. Listed coverage does not establish legal compliance or suitability for a particular loan.</p>
              <a className="zad-inline" href="/supported-states">Compare supported states →</a>
            </div>
          </section>

          <section className="zad-section">
            <div className="zad-wrap zad-two">
              <div>
                <div className="zad-kicker">Our approach</div>
                <h2>Professional workflows with responsible review.</h2>
                <p>We believe document preparation should be easier to manage, while lenders and their closing professionals remain responsible for verifying the underlying information and reviewing the final documents.</p>
                <ul className="zad-principles">
                  <li>Review transaction details before generating documents.</li>
                  <li>Confirm extracted information against the source report.</li>
                  <li>Obtain appropriate legal and professional review before execution.</li>
                  <li>Use fictional or appropriately redacted information during initial beta testing.</li>
                </ul>
                <div className="zad-actions"><a href="/security" className="zad-inline">Read our security and data-handling guidance →</a></div>
              </div>
              <article className="zad-commercial">
                <div className="zad-kicker">Pricing and early access</div>
                <h3>Flexible options for different lending volumes.</h3>
                <p>ZapDocs offers complimentary beta access to approved lending professionals. Its proposed commercial pricing includes a pay-per-package option and monthly subscriptions for different document volumes.</p>
                <p>See the pricing page for confirmed availability, current rates and package allowances. Proposed plans are subject to confirmation before purchase.</p>
                <div className="zad-actions"><a href="/pricing" className="zad-button primary">View pricing</a><a href="/beta" className="zad-inline">Join with an invitation</a></div>
              </article>
            </div>
          </section>

          <section className="zad-section" aria-labelledby="zad-next">
            <div className="zad-wrap">
              <div className="zad-final">
                <div><h2 id="zad-next">See how ZapDocs fits your lending business.</h2><p>Request a complimentary walkthrough, discuss beta eligibility or explore the sample document and support resources before getting started.</p></div>
                <div className="zad-actions"><a className="zad-button primary" href="/demo">Book a demo</a><a className="zad-button" href="/help-center">Help Center</a></div>
              </div>
              <p className="zad-note" style={{ marginTop: 15 }}>ZapDocs provides document preparation software, not legal advice, a title opinion, lending decisions or loan servicing. Generated drafts require independent qualified review before use.</p>
            </div>
          </section>
        </main>
        <footer className="zad-footer">
          <div className="zad-wrap">
            <span>© {new Date().getFullYear()} ZapDocs · Loan document automation</span>
            <nav aria-label="Legal and company resources">
              <a href="/contact">Contact</a>
              <a href="/sample-documents">Sample documents</a>
              <a href="/help-center">Help Center</a>
              <a href="/terms">Terms</a>
              <a href="/privacy">Privacy</a>
              <a href="/accessibility">Accessibility</a>
            </nav>
          </div>
        </footer>
      </div>
    </>
  );
}
