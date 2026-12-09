import { useEffect } from "react";
import Header from "./Header";

const CONTACT = (import.meta.env.VITE_ZAPDOCS_LEGAL_EMAIL || "").trim();
const legalPages = [
  ["/terms", "Terms of Use"],
  ["/privacy", "Privacy Policy"],
  ["/accessibility", "Accessibility"],
];

export default function LegalLayout({ policy, path, onNavigate }) {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${policy.title} | ZapDocs`;
    window.scrollTo(0, 0);
    document.getElementById("legal-main")?.focus({ preventScroll: true });
    return () => { document.title = previousTitle; };
  }, [path, policy.title]);

  const navigate = (href) => {
    if (typeof onNavigate === "function") onNavigate(href);
    else window.location.assign(href);
  };

  const follow = (event, href) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (href !== path) navigate(href);
    else window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const sectionId = (index) => `legal-section-${index + 1}`;
  const goToSection = (event, id) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    const header = document.querySelector(".zd-legal-shell > .zap-nav-wrap");
    const offset = (header?.getBoundingClientRect().height || 0) + 24;
    const top = target.getBoundingClientRect().top + window.scrollY - offset;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? "auto" : "smooth" });
    target.focus({ preventScroll: true });
  };

  return (
    <div className="zd-legal-shell">
      <style>{`
        .zd-legal-shell {
          min-height: 100vh;
          font-family: Inter, system-ui, Arial, sans-serif;
          background: #fff;
          color: #101c32;
        }
        .zd-legal-page {
          --legal-blue: #302dfb;
          --legal-ink: #101c32;
          --legal-muted: #52637b;
          --legal-line: #e0e6f0;
          line-height: 1.7;
          text-align: left;
        }
        .zd-legal-page *, .zd-legal-page *::before, .zd-legal-page *::after { box-sizing: border-box; }
        .zd-legal-page a { color: var(--legal-blue); text-underline-offset: 3px; }
        .zd-legal-page a:focus-visible, .zd-legal-skip:focus-visible { outline: 3px solid #302dfb; outline-offset: 4px; }
        .zd-legal-skip { position: fixed; top: -100px; left: 16px; z-index: 1000; padding: 10px 16px; border-radius: 8px; background: #fff; color: #302dfb; }
        .zd-legal-skip:focus { top: 10px; }
        .zd-legal-container { width: min(1180px, calc(100% - 72px)); margin: 0 auto; }
        .zd-legal-hero { background: linear-gradient(135deg, #fff 0%, #f5f7fc 56%, #e9edff 100%); border-bottom: 1px solid var(--legal-line); padding: 66px 0 62px; }
        .zd-legal-breadcrumb { display: flex; align-items: center; flex-wrap: wrap; gap: 11px; color: var(--legal-muted); font-size: 13px; margin: 0 0 25px; }
        .zd-legal-breadcrumb a { text-decoration: none; color: var(--legal-muted); }
        .zd-legal-breadcrumb a:hover { color: var(--legal-blue); }
        .zd-legal-eyebrow { display: inline-flex; align-items: center; gap: 9px; border: 1px solid #dce3f5; background: #fff; border-radius: 999px; padding: 7px 13px; font-size: 11px; letter-spacing: 1.05px; font-weight: 750; color: #34466b; }
        .zd-legal-eyebrow::before { content: ''; width: 7px; height: 7px; background: var(--legal-blue); border-radius: 50%; }
        .zd-legal-hero h1 { margin: 18px 0 12px; font-size: clamp(39px, 5vw, 64px); letter-spacing: -.045em; line-height: 1.1; font-weight: 800; color: var(--legal-ink); }
        .zd-legal-hero h1 span { color: var(--legal-blue); }
        .zd-legal-hero p { margin: 0; max-width: 680px; color: var(--legal-muted); font-size: 16px; }
        .zd-legal-body { background: #f8f9fc; padding: 44px 0 72px; }
        .zd-legal-grid { display: grid; grid-template-columns: minmax(210px, 265px) minmax(0, 1fr); gap: 30px; align-items: start; }
        .zd-legal-sidebar { display: grid; gap: 16px; }
        .zd-legal-panel { border: 1px solid var(--legal-line); background: #fff; border-radius: 14px; padding: 18px; }
        .zd-legal-panel-label { margin: 0 0 11px; color: #64748b; font-size: 11px; font-weight: 750; letter-spacing: .08em; text-transform: uppercase; }
        .zd-legal-page-links, .zd-legal-toc { display: flex; flex-direction: column; gap: 3px; }
        .zd-legal-page-links a, .zd-legal-toc a { display: block; color: #45546c; text-decoration: none; border-radius: 7px; padding: 8px 10px; font-size: 13px; line-height: 1.45; }
        .zd-legal-page-links a:hover, .zd-legal-toc a:hover { color: var(--legal-blue); background: #f1f3ff; }
        .zd-legal-page-links a[aria-current='page'] { font-weight: 700; color: var(--legal-blue); background: #ededff; }
        .zd-legal-toc a { padding: 6px 9px; }
        .zd-legal-document { min-width: 0; background: #fff; border: 1px solid var(--legal-line); border-radius: 16px; padding: clamp(24px, 4vw, 48px); box-shadow: 0 12px 36px rgba(30, 43, 80, .035); }
        .zd-legal-document:focus { outline: none; }
        .zd-legal-document section { padding: 25px 0; border-bottom: 1px solid var(--legal-line); scroll-margin-top: 190px; }
        .zd-legal-document section:first-child { padding-top: 0; }
        .zd-legal-document section:last-child { border-bottom: 0; padding-bottom: 0; }
        .zd-legal-document section:focus { outline: none; }
        .zd-legal-document h2 { display: flex; align-items: baseline; gap: 13px; margin: 0 0 12px; color: var(--legal-ink); font-weight: 730; font-size: clamp(18px, 2vw, 23px); line-height: 1.35; letter-spacing: -.025em; }
        .zd-legal-number { color: var(--legal-blue); font-size: 13px; font-weight: 700; flex-shrink: 0; letter-spacing: 0; }
        .zd-legal-document p { color: #45546c; font-size: 15px; line-height: 1.85; margin: 0; overflow-wrap: anywhere; white-space: pre-line; }
        .zd-legal-footer { border-top: 1px solid var(--legal-line); background: #fff; padding: 32px 0; }
        .zd-legal-footer-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px; color: #64748b; font-size: 13px; }
        .zd-legal-footer nav { display: flex; gap: 20px; flex-wrap: wrap; }
        .zd-legal-footer a { color: #52637b; text-decoration: none; }
        .zd-legal-footer a:hover { color: var(--legal-blue); }
        @media (max-width: 850px) {
          .zd-legal-container { width: calc(100% - 36px); }
          .zd-legal-hero { padding: 44px 0; }
          .zd-legal-body { padding: 24px 0 48px; }
          .zd-legal-grid { grid-template-columns: 1fr; gap: 18px; }
          .zd-legal-page-links { flex-direction: row; flex-wrap: wrap; }
          .zd-legal-toc { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .zd-legal-document section { scroll-margin-top: 125px; }
        }
        @media (max-width: 480px) {
          .zd-legal-hero h1 { font-size: 39px; }
          .zd-legal-toc { grid-template-columns: 1fr; }
          .zd-legal-document { padding: 22px; }
          .zd-legal-footer nav { gap: 12px; }
        }
        @media print {
          .zd-legal-shell > .zap-nav-wrap, .zd-legal-skip, .zd-legal-sidebar, .zd-legal-breadcrumb, .zd-legal-footer { display: none !important; }
          .zd-legal-container { width: 100%; }
          .zd-legal-grid { display: block; }
          .zd-legal-hero, .zd-legal-body { padding: 12px 0; background: white; }
          .zd-legal-document { border: 0; box-shadow: none; padding: 0; }
          .zd-legal-document h2 { break-after: avoid; }
        }
      `}</style>
      <a className="zd-legal-skip" href="#legal-main">Skip to content</a>
      {/* Use the actual shared public-site header, not a separate legal header. */}
      <Header
        onHome={() => navigate("/")}
        onLaunch={() => navigate("/app")}
        onPricing={() => navigate("/pricing")}
        onDemo={() => navigate("/demo")}
      />

      <div className="zd-legal-page">
        <section className="zd-legal-hero" aria-labelledby="legal-title">
          <div className="zd-legal-container">
            <nav className="zd-legal-breadcrumb" aria-label="Breadcrumb">
              <a href="/" onClick={(e) => follow(e, "/")}>Home</a>
              <span aria-hidden="true">/</span>
              <span>Legal</span><span aria-hidden="true">/</span>
              <span aria-current="page">{policy.title}</span>
            </nav>
            <div className="zd-legal-eyebrow">ZAPDOCS LEGAL</div>
            <h1 id="legal-title">{policy.title.split(" ").slice(0, -1).join(" ")}{" "}<span>{policy.title.split(" ").at(-1)}</span></h1>
            <p>Legal information about the ZapDocs website and platform.</p>
          </div>
        </section>

        <div className="zd-legal-body">
          <div className="zd-legal-container zd-legal-grid">
            <aside className="zd-legal-sidebar" aria-label="Legal navigation">
              <div className="zd-legal-panel">
                <div className="zd-legal-panel-label">Legal resources</div>
                <nav className="zd-legal-page-links" aria-label="Legal pages">
                  {legalPages.map(([href, label]) => (
                    <a key={href} href={href} aria-current={path === href ? "page" : undefined} onClick={(e) => follow(e, href)}>{label}</a>
                  ))}
                </nav>
              </div>
              <div className="zd-legal-panel">
                <div className="zd-legal-panel-label">On this page</div>
                <nav className="zd-legal-toc" aria-label="Table of contents">
                  {policy.sections.map(([heading], index) => (
                    <a key={index} href={`#${sectionId(index)}`} onClick={(e) => goToSection(e, sectionId(index))}>{heading}</a>
                  ))}
                  <a href="#legal-contact" onClick={(e) => goToSection(e, "legal-contact")}>Contact us</a>
                </nav>
              </div>
            </aside>

            <main id="legal-main" className="zd-legal-document" tabIndex={-1} aria-labelledby="legal-title">
              {policy.sections.map(([heading, body], index) => (
                <section key={index} id={sectionId(index)} tabIndex={-1} aria-labelledby={`${sectionId(index)}-heading`}>
                  <h2 id={`${sectionId(index)}-heading`}><span aria-hidden="true" className="zd-legal-number">{String(index + 1).padStart(2, "0")}</span>{heading}</h2>
                  <p>{body}</p>
                </section>
              ))}
              <section id="legal-contact" tabIndex={-1} aria-labelledby="legal-contact-heading">
                <h2 id="legal-contact-heading"><span aria-hidden="true" className="zd-legal-number">{String(policy.sections.length + 1).padStart(2, "0")}</span>Contact us</h2>
                <p>{CONTACT ? <>For questions or requests, email <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.</> : "A monitored legal and support contact address will be provided before public launch."}</p>
              </section>
            </main>
          </div>
        </div>

        <footer className="zd-legal-footer">
          <div className="zd-legal-container zd-legal-footer-row">
            <span>© {new Date().getFullYear()} ZapDocs. All rights reserved.</span>
            <nav aria-label="Footer navigation">
              {legalPages.map(([href, label]) => <a key={href} href={href} onClick={(e) => follow(e, href)}>{label}</a>)}
              <a href="/contact" onClick={(e) => follow(e, "/contact")}>Contact</a>
            </nav>
          </div>
        </footer>
      </div>
    </div>
  );
}
