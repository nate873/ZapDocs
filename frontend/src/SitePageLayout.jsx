import { useEffect } from "react";
import { siteLinks } from "./SiteNavigation";
import { SITE_ORIGIN, canonicalUrl, brandTitle, pageDescription, useSiteSeo } from "./SiteSeo.js";

const groups = ["Platform", "Solutions", "Resources", "Company", "Support"];
const email =
  import.meta.env.VITE_ZAPDOCS_SUPPORT_EMAIL ||
  import.meta.env.VITE_ZAPDOCS_LEGAL_EMAIL ||
  "";

const relatedByGroup = {
  Platform: [
    ["/loan-document-software", "Automated loan document software"],
    ["/private-lenders", "Software for private lenders"],
    ["/ai-preliminary-title-report-extraction", "AI preliminary title report extraction"],
  ],
  Solutions: [
    ["/document-generation", "Loan document generation"],
    ["/hard-money-loan-document-software", "Hard money loan document software"],
    ["/pricing", "Document software pricing"],
  ],
  Resources: [
    ["/loan-document-software", "Loan document software"],
    ["/document-generation", "Document generation workflow"],
    ["/loan-document-software-comparison", "Compare loan document software"],
  ],
  Company: [
    ["/platform", "Explore the ZapDocs platform"],
    ["/private-lenders", "Software for private lenders"],
    ["/security", "Security information"],
  ],
  Support: [
    ["/product-guide", "Product guide"],
    ["/getting-started", "Getting started"],
    ["/contact-support", "Contact support"],
  ],
};

export default function SitePageLayout({ page, children }) {
  const url = canonicalUrl(page.path);
  const title = brandTitle(page.seoTitle || page.metaTitle || page.title);
  const description = pageDescription(
    [page.metaDescription, page.description, page.lead, page.sections?.[0]?.[1], page.title]
      .find(value => typeof value === "string" && value.trim()) || ""
  );
  const webPageType =
    page.path === "/about" ? "AboutPage" :
    page.path === "/contact" || page.path === "/contact-support" ? "ContactPage" : "WebPage";

  const schemaJson = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": webPageType,
        "@id": url + "#webpage",
        url,
        name: title,
        description,
        inLanguage: "en-US",
        isPartOf: { "@id": SITE_ORIGIN + "/#website" },
        publisher: { "@id": SITE_ORIGIN + "/#organization" },
        breadcrumb: { "@id": url + "#breadcrumb" },
      },
      {
        "@type": "BreadcrumbList",
        "@id": url + "#breadcrumb",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_ORIGIN + "/" },
          { "@type": "ListItem", position: 2, name: page.title, item: url },
        ],
      },
    ],
  });

  useSiteSeo({ title, description, canonical: url, schemaJson });
  useEffect(() => { window.scrollTo(0, 0); }, [page.path]);

  const related = (relatedByGroup[page.group] || []).filter(([path]) => path !== page.path);

  return (
    <div className="zsite">
      <style>{`
        .zsite{background:white;color:#080d36;min-height:100vh;font-family:Inter,system-ui,sans-serif;line-height:1.65}
        .zsite *{box-sizing:border-box}
        .zsite a{color:inherit;text-decoration:none}
        .zsite a:hover{text-decoration:underline}
        .zsite a:focus-visible{outline:3px solid #2f63ff;outline-offset:4px}
        .zsite .wrap{max-width:1220px;margin:auto;padding:0 28px}
        .zsite header{border-bottom:1px solid #e7e9ef}
        .zsite .nav{display:flex;align-items:center;gap:24px;justify-content:space-between;padding-block:24px;flex-wrap:wrap}
        .zsite .brand{font-size:25px;font-weight:850;letter-spacing:-1px;display:flex;align-items:center;gap:10px}
        .zsite .mark{width:38px;height:42px;background:#2f63ff;clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%);display:grid;place-items:center;color:white;font-size:24px}
        .zsite .navlinks{display:flex;gap:22px;flex-wrap:wrap;font-weight:650;font-size:15px}
        .zsite .cta{display:inline-block;background:#43e19a;color:#080d36;border-radius:999px;padding:13px 24px;font-weight:700}
        .zsite .hero{background:#f5f7fb;padding:76px 0;border-bottom:1px solid #e7e9ef}
        .zsite .breadcrumbs{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 22px;font-size:14px;color:#59627a}
        .zsite .breadcrumbs a{color:#2455e8;text-decoration:underline;text-underline-offset:3px}
        .zsite .eyebrow{color:#2455e8;font-size:13px;text-transform:uppercase;letter-spacing:1.5px;font-weight:750}
        .zsite h1{font-size:clamp(38px,5vw,64px);line-height:1.1;letter-spacing:-2px;margin:12px 0 18px}
        .zsite .lead{font-size:21px;color:#59627a;max-width:780px;margin:0 0 26px}
        .zsite .body{display:grid;grid-template-columns:235px 1fr;gap:55px;padding-block:56px 80px}
        .zsite aside{border-right:1px solid #e7e9ef;padding-right:24px}
        .zsite aside a{display:block;padding:8px 12px;border-radius:8px}
        .zsite aside a[aria-current=page]{background:#edf2ff;color:#2455e8;font-weight:700}
        .zsite section{border-bottom:1px solid #e7e9ef;padding:0 0 24px;margin-bottom:28px}
        .zsite h2{font-size:25px;letter-spacing:-.5px;margin:0 0 10px}
        .zsite p{color:#59627a;margin:0 0 12px}
        .zsite .footergrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:25px;padding-block:45px}
        .zsite footer{border-top:1px solid #e7e9ef}
        .zsite footer a{display:block;margin:8px 0}
        .zsite .bottom{display:flex;gap:18px;flex-wrap:wrap;align-items:center;border-top:1px solid #e7e9ef;padding-block:20px;font-size:13px}
        .zsite .secondary{display:inline-block;padding:12px 18px;font-weight:650;color:#2455e8}
        .zsite .stepgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px}
        .zsite .stepgrid div{background:#f5f7fb;border:1px solid #e7e9ef;border-radius:12px;padding:18px;display:flex;flex-direction:column;gap:10px}
        .zsite .stepgrid span{color:#2455e8;font-size:13px;font-weight:750}
        .zsite .next{background:#f5f7fb;padding:24px;border-radius:12px}
        .zsite .related{margin:8px 0 0;padding-left:20px}
        .zsite .related li{margin:7px 0}
        .zsite .related a{color:#2455e8;text-decoration:underline;text-underline-offset:3px}
        .zsite .skip{position:absolute;left:12px;top:-100px;background:white;padding:10px}
        .zsite .skip:focus{top:10px}
        @media(max-width:720px){
          .zsite .body{grid-template-columns:1fr;gap:25px}
          .zsite aside{border-right:0;border-bottom:1px solid #e7e9ef;padding-bottom:18px}
          .zsite .hero{padding:42px 0}
          .zsite .navlinks{gap:12px}
          .zsite .wrap{padding-inline:20px}
        }
      `}</style>
      <a className="skip" href="#site-main">Skip to content</a>
      <header>
        <div className="wrap nav">
          <a className="brand" href="/">
            <span className="mark" aria-hidden="true">Z</span>ZapDocs
          </a>
          <nav className="navlinks" aria-label="Main navigation">
            <a href="/platform">Platform</a>
            <a href="/document-generation">Documents</a>
            <a href="/private-lenders">Lenders</a>
            <a href="/product-guide">Resources</a>
            <a href="/about">Company</a>
          </nav>
          <a className="cta" href="/app">Open ZapDocs</a>
        </div>
      </header>
      <main id="site-main">
        <div className="hero">
          <div className="wrap">
            <nav className="breadcrumbs" aria-label="Breadcrumb">
              <a href="/">Home</a>
              <span aria-hidden="true">/</span>
              <span aria-current="page">{page.title}</span>
            </nav>
            <div className="eyebrow">{page.group}</div>
            <h1>{page.headline || page.title}</h1>
            <p className="lead">{page.lead}</p>
            <a className="cta" href={page.contact ? (page.path === "/contact-support" ? "#site-main" : "/contact-support") : "/free-trial"}>
              {page.contact ? "Support information" : "Start Free Trial"}
            </a>{" "}
            <a className="secondary" href="/app">Open ZapDocs</a>
          </div>
        </div>
        <div className="wrap body">
          <aside>
            <nav aria-label={`${page.group} pages`}>
              <strong>{page.group}</strong>
              {siteLinks.filter(x => x.group === page.group).map(x => (
                <a key={x.path} href={x.path} aria-current={x.path === page.path ? "page" : undefined}>
                  {x.label}
                </a>
              ))}
            </nav>
          </aside>
          <article>
            {page.steps?.length > 0 && (
              <section className="stepgrid" aria-label="Workflow">
                {page.steps.map((step, i) => (
                  <div key={step}>
                    <span>{String(i + 1).padStart(2, "0")}</span><strong>{step}</strong>
                  </div>
                ))}
              </section>
            )}
            {(page.sections || []).map(([heading, body]) => (
              <section key={heading}><h2>{heading}</h2><p>{body}</p></section>
            ))}
            {page.contact && (
              <section>
                <h2>Contact information</h2>
                {email ? <p>Email <a href={`mailto:${email}`}>{email}</a>.</p> : <p>Public support contact details will be listed before launch.</p>}
              </section>
            )}
            {children}
            {related.length > 0 && (
              <section>
                <h2>Related resources</h2>
                <ul className="related">
                  {related.map(([path, label]) => <li key={path}><a href={path}>{label}</a></li>)}
                </ul>
              </section>
            )}
            <section className="next">
              <h2>Ready to explore ZapDocs?</h2>
              <p>Start with a fictional loan or visit the help center for guidance.</p>
              <a className="cta" href="/free-trial">Start Free Trial</a>{" "}
              <a className="secondary" href="/help-center">Visit Help Center</a>
            </section>
            <a href="/">Return to homepage</a>
          </article>
        </div>
      </main>
      <footer>
        <div className="wrap footergrid">
          {groups.map(g => (
            <div key={g}>
              <strong>{g}</strong>
              {siteLinks.filter(x => x.group === g).map(x => <a key={x.path} href={x.path}>{x.label}</a>)}
            </div>
          ))}
        </div>
        <div className="wrap bottom">
          <span>© {new Date().getFullYear()} ZapDocs. All rights reserved.</span>
          <a href="/terms">Terms</a><a href="/privacy">Privacy Policy</a><a href="/accessibility">Accessibility</a>
        </div>
      </footer>
    </div>
  );
}
