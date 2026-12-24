import { useEffect, useRef, useState } from "react";
import Header from "./Header.jsx";
import { useSiteSeo } from "./SiteSeo.js";

const SITE = "https://zapdocs.app";
const CANONICAL = `${SITE}/contact-support`;
const SUPPORT_EMAIL = "nate@zapdocs.app";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HAS_EMAIL = EMAIL_PATTERN.test(SUPPORT_EMAIL) && !/[?&#%;]/.test(SUPPORT_EMAIL);
const TOPICS = [
  "Account, sign-in or beta access",
  "Pricing, billing or plan allowance",
  "Loan records or saved profiles",
  "Document generation or templates",
  "Smart Prelim Import (AI extraction)",
  "California MLDS (RE 882 / RE 885)",
  "Payment calculations or schedules",
  "Servicing agreement or lender disclosures",
  "PDF preview, download or formatting",
  "Bug report",
  "Feature request",
  "Privacy, security or accessibility",
  "Other",
];
const STATES = ["California", "Florida", "Tennessee", "Texas", "Georgia"];
const EMPTY = { name: "", email: "", topic: "", state: "", subject: "", message: "", steps: "" };
const SCHEMA = JSON.stringify({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ContactPage",
      "@id": `${CANONICAL}#webpage`,
      name: "Contact ZapDocs Support",
      description: "Get help with ZapDocs loan document generation, billing, accounts, AI prelim import and supported workflows.",
      url: CANONICAL,
      inLanguage: "en-US",
      isPartOf: { "@id": `${SITE}/#website` },
      about: { "@id": `${SITE}/#organization` },
      breadcrumb: { "@id": `${CANONICAL}#breadcrumb` },
      ...(HAS_EMAIL ? { mainEntity: { "@type": "ContactPoint", contactType: "customer support", email: SUPPORT_EMAIL } } : {}),
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${CANONICAL}#breadcrumb`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: "Help Center", item: `${SITE}/help-center` },
        { "@type": "ListItem", position: 3, name: "Contact Support", item: CANONICAL },
      ],
    },
  ],
});

function SupportRequest() {
  const [data, setData] = useState(EMPTY);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const formRef = useRef(null);
  const previewRef = useRef(null);

  function change(key, value) {
    setData(previous => ({ ...previous, [key]: value }));
    setErrors(previous => ({ ...previous, [key]: undefined }));
    setStatus("");
    setShowPreview(false);
  }

  const subject = `[ZapDocs Support] ${data.subject.trim()}`;
  const body = [
    `Name: ${data.name.trim()}`,
    `Account or contact email: ${data.email.trim()}`,
    `Support category: ${data.topic}`,
    `Loan state: ${data.state || "Not applicable"}`,
    "", "Issue description:", data.message.trim(),
    "", "Steps to reproduce / troubleshooting:", data.steps.trim() || "Not provided",
  ].join("\n");
  const request = `Subject: ${subject}\n\n${body}`;

  function validate() {
    const next = {};
    if (!data.name.trim()) next.name = "Enter your full name.";
    if (!EMAIL_PATTERN.test(data.email.trim())) next.email = "Enter a valid email address.";
    if (!TOPICS.includes(data.topic)) next.topic = "Choose a support category.";
    if (!data.subject.trim()) next.subject = "Enter a short subject.";
    if (!data.message.trim()) next.message = "Describe the issue you are experiencing.";
    if (!consent) next.consent = "Confirm that you have removed sensitive information.";
    setErrors(next);
    if (Object.keys(next).length) {
      setShowPreview(false);
      setStatus("Please review the highlighted fields before continuing.");
      formRef.current?.querySelector(`#zcs-${Object.keys(next)[0]}`)?.focus();
      return false;
    }
    return true;
  }

  function openEmail(event) {
    event.preventDefault();
    if (!validate()) return;
    setShowPreview(true);
    if (!HAS_EMAIL) {
      setStatus("The support email is not configured. Copy your request and use your existing ZapDocs support contact, or visit the Help Center.");
      return;
    }
    const uri = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    if (uri.length > 1900) {
      setStatus("Your request is ready. It is long, so copy it into your email application to avoid losing text.");
      return;
    }
    setStatus("Your email application may open with a draft. Review and send it yourself. No support ticket has been submitted.");
    window.location.href = uri;
  }

  async function copyRequest() {
    if (!validate()) return;
    setShowPreview(true);
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(request);
      setStatus(HAS_EMAIL ? `Request copied. Paste it into an email to ${SUPPORT_EMAIL}.` : "Request copied. Paste it into an email to your existing ZapDocs support contact.");
    } catch {
      setStatus("Automatic copying is unavailable. Select and copy the request text below.");
    }
  }

  const a11y = key => ({
    "aria-invalid": Boolean(errors[key]),
    "aria-describedby": errors[key] ? `zcs-error-${key}` : undefined,
  });
  const error = key => errors[key] ? <small className="zcs-error" id={`zcs-error-${key}`}>{errors[key]}</small> : null;
  const input = (key, label, placeholder, type = "text", autoComplete) => (
    <div className="zcs-field">
      <label htmlFor={`zcs-${key}`}>{label} <span aria-hidden="true">*</span></label>
      <input id={`zcs-${key}`} type={type} autoComplete={autoComplete} value={data[key]} maxLength={key === "subject" ? 160 : 200} placeholder={placeholder} onChange={event => change(key, event.target.value)} required {...a11y(key)} />
      {error(key)}
    </div>
  );

  return (
    <section className="zcs-form-card" aria-labelledby="zcs-form-title">
      <div className="zcs-form-heading">
        <h2 id="zcs-form-title">Prepare a support request</h2>
        <p>Tell us which feature you are using and what went wrong. Fields marked * are required.</p>
      </div>
      <form ref={formRef} onSubmit={openEmail} noValidate>
        <div className="zcs-grid">
          {input("name", "Full name", "Your full name", "text", "name")}
          {input("email", "Account or contact email", "you@company.com", "email", "email")}
        </div>
        <div className="zcs-grid">
          <div className="zcs-field">
            <label htmlFor="zcs-topic">Support category <span aria-hidden="true">*</span></label>
            <select id="zcs-topic" value={data.topic} onChange={event => change("topic", event.target.value)} required {...a11y("topic")}>
              <option value="">Choose a category</option>
              {TOPICS.map(topic => <option key={topic} value={topic}>{topic}</option>)}
            </select>
            {error("topic")}
          </div>
          <div className="zcs-field">
            <label htmlFor="zcs-state">Loan state <span className="zcs-optional">(optional)</span></label>
            <select id="zcs-state" value={data.state} onChange={event => change("state", event.target.value)}>
              <option value="">Not applicable</option>
              {STATES.map(state => <option key={state} value={state}>{state}</option>)}
              <option>Other state</option>
            </select>
          </div>
        </div>
        {input("subject", "Subject", "Example: Unable to download a loan package")}
        <div className="zcs-field">
          <label htmlFor="zcs-message">Describe your issue <span aria-hidden="true">*</span></label>
          <textarea id="zcs-message" value={data.message} rows={5} maxLength={2500} placeholder="What were you trying to do? Include the screen, document type, and any error message with sensitive details removed." onChange={event => change("message", event.target.value)} required {...a11y("message")} />
          <div className="zcs-field-end">{error("message")}<small className="zcs-count">{data.message.length}/2500</small></div>
        </div>
        <div className="zcs-field">
          <label htmlFor="zcs-steps">Steps to reproduce <span className="zcs-optional">(optional)</span></label>
          <textarea id="zcs-steps" value={data.steps} rows={3} maxLength={1500} placeholder="What steps did you take? What browser are you using? What result did you expect?" onChange={event => change("steps", event.target.value)} />
          <small className="zcs-count">{data.steps.length}/1500</small>
        </div>
        <div className="zcs-privacy">
          <strong>Protect borrower and account information</strong>
          <p>Do not include passwords, Social Security numbers, banking information, API keys, signed loan documents or unredacted borrower data. Use fictional or redacted examples.</p>
          <label className="zcs-consent" htmlFor="zcs-consent">
            <input id="zcs-consent" type="checkbox" checked={consent} onChange={event => { setConsent(event.target.checked); setErrors(previous => ({ ...previous, consent: undefined })); setStatus(""); setShowPreview(false); }} required {...a11y("consent")} />
            <span>I confirm that I have removed sensitive information and reviewed the <a href="/privacy" target="_blank" rel="noopener noreferrer">Privacy Policy</a>.</span>
          </label>
          {error("consent")}
        </div>
        {!HAS_EMAIL && <p className="zcs-config">The support email is not configured. You can still prepare and copy a request for your existing ZapDocs support contact.</p>}
        <div className="zcs-actions">
          {HAS_EMAIL ? <button className="zcs-button zcs-primary" type="submit">Open email draft <span aria-hidden="true">↗</span></button> : <button className="zcs-button zcs-primary" type="button" onClick={copyRequest}>Copy support request</button>}
          {HAS_EMAIL && <button className="zcs-button" type="button" onClick={copyRequest}>Copy request</button>}
        </div>
        <p className="zcs-note">This form prepares an email on your device. It does not send your message, create a ticket, upload documents or store the request on a ZapDocs server.</p>
        <div aria-live="polite" role="status" className={status ? "zcs-status" : "zcs-empty-status"}>{status}</div>
        {showPreview && (
          <div className="zcs-preview">
            <label htmlFor="zcs-preview">Prepared request</label>
            {HAS_EMAIL && <p className="zcs-note">To: {SUPPORT_EMAIL}</p>}
            <textarea id="zcs-preview" ref={previewRef} rows={8} readOnly value={request} />
            <button type="button" className="zcs-button zcs-small" onClick={() => { previewRef.current?.focus(); previewRef.current?.select(); }}>Select request text</button>
          </div>
        )}
      </form>
    </section>
  );
}

const RESOURCES = [
  { title: "Help Center", description: "Find answers to common product and workflow questions.", href: "/help-center" },
  { title: "Pricing and billing", description: "Compare plans, beta access and package allowances.", href: "/pricing" },
  { title: "Supported states", description: "Review state-specific workflows and document availability.", href: "/supported-states" },
  { title: "Open ZapDocs", description: "Sign in to review saved loans and account settings.", href: "/app" },
];

export default function ContactSupport() {
  useSiteSeo({
    title: "Contact Support | ZapDocs",
    description: "Get help with ZapDocs loan document generation, account access, billing, AI prelim import, editable disclosures and state-specific loan workflows.",
    canonical: CANONICAL,
    schemaJson: SCHEMA,
  });
  useEffect(() => { window.scrollTo(0, 0); }, []);
  const navigate = path => () => window.location.assign(path);

  return (
    <>
      <Header onHome={navigate("/")} onLaunch={navigate("/app")} onPricing={navigate("/pricing")} onDemo={navigate("/demo")} />
      <div className="zcs-page">
        <style>{`
          .zcs-page{--ink:#101333;--blue:#3823ee;--muted:#566075;--line:#e0e5ee;--soft:#f5f6fb;background:#fff;color:var(--ink);font-family:Inter,system-ui,sans-serif;line-height:1.55;min-height:70vh}
          .zcs-page *{box-sizing:border-box}.zcs-wrap{max-width:1220px;margin:0 auto;padding:0 28px}.zcs-page a{color:var(--blue);text-decoration:none}.zcs-page a:hover{text-decoration:underline}.zcs-page :focus-visible{outline:3px solid #6587f5;outline-offset:3px}
          .zcs-page h1,.zcs-page h2,.zcs-page h3{line-height:1.17;letter-spacing:-.035em;color:var(--ink)}.zcs-page h1{font-size:clamp(39px,5vw,64px);margin:12px 0 15px;letter-spacing:-.055em}.zcs-page h2{font-size:26px;margin:0 0 12px}.zcs-page h3{font-size:18px;margin:0 0 8px}.zcs-page p{margin:0 0 14px;color:var(--muted)}
          .zcs-hero{padding:32px 0 50px;border-bottom:1px solid var(--line);background:radial-gradient(ellipse at top right,#e8e8ff,transparent 72%),#f7f8fd}.zcs-breadcrumb{display:flex;align-items:center;gap:9px;flex-wrap:wrap;font-size:13px;color:var(--muted);margin-bottom:24px}.zcs-lead{font-size:19px;max-width:730px}.zcs-hero-links{display:flex;gap:18px;flex-wrap:wrap;margin-top:20px;align-items:center;font-size:14px;font-weight:750}
          .zcs-content{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(0,.85fr);gap:26px;align-items:start;padding-top:42px;padding-bottom:56px}.zcs-form-card,.zcs-side-card{min-width:0;border:1px solid var(--line);border-radius:18px;background:white;padding:28px}.zcs-form-card{box-shadow:0 10px 40px #14153008}.zcs-form-heading{margin-bottom:25px}.zcs-form-heading p{font-size:15px;margin:0}
          .zcs-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.zcs-field{min-width:0;margin-bottom:19px}.zcs-field label,.zcs-preview label{display:block;font-size:14px;font-weight:750;margin:0 0 7px}.zcs-field label>span:not(.zcs-optional){color:var(--blue)}.zcs-optional{font-weight:400;color:var(--muted);font-size:12px}
          .zcs-page input:not([type=checkbox]),.zcs-page textarea,.zcs-page select{display:block;width:100%;max-width:100%;min-width:0;border:1px solid #cdd5e4;border-radius:9px;color:var(--ink);background:#fff;padding:12px 13px;font:inherit;font-size:14px;line-height:1.45}.zcs-page select{height:46px}.zcs-page textarea{resize:vertical;min-height:85px}.zcs-page input::placeholder,.zcs-page textarea::placeholder{color:#717b8d}.zcs-page [aria-invalid=true]{border-color:#b42318!important}.zcs-error{display:block;color:#a51b16;font-size:13px;margin-top:5px}.zcs-field-end{display:flex;align-items:flex-start;gap:8px}.zcs-count{display:block;font-size:12px;color:var(--muted);text-align:right;margin-top:5px;margin-left:auto}
          .zcs-privacy{background:#f6f7fc;border:1px solid #e0e4f1;border-radius:12px;padding:17px;margin:3px 0 20px}.zcs-privacy>strong{font-size:14px}.zcs-privacy p{font-size:13px;margin:5px 0 12px}.zcs-consent{display:flex;align-items:flex-start;gap:9px;font-size:13px;line-height:1.55;color:var(--ink)}.zcs-consent input{flex-shrink:0;width:17px;height:17px;margin:2px 0 0;accent-color:var(--blue)}.zcs-consent a{text-decoration:underline}
          .zcs-actions{display:flex;gap:10px;flex-wrap:wrap;align-items:center}.zcs-button{display:inline-flex;align-items:center;justify-content:center;gap:10px;padding:11px 18px;min-height:46px;border:1px solid #cdd5e4;border-radius:999px;background:#fff;color:var(--ink);font:inherit;font-size:14px;font-weight:750;cursor:pointer;text-align:center}.zcs-button:hover{border-color:#9185f2;background:#faf9ff}.zcs-primary{background:var(--blue);border-color:var(--blue);color:#fff}.zcs-primary:hover{background:#2d1ac8;border-color:#2d1ac8}.zcs-small{font-size:13px;padding:8px 14px;min-height:36px;margin-top:10px}.zcs-page .zcs-note{font-size:12px;line-height:1.55;margin:12px 0 0}.zcs-page .zcs-config{font-size:13px;color:#69501b;padding:11px 12px;border:1px solid #eedda9;border-radius:8px;background:#fffbef}.zcs-status{margin-top:14px;background:#f3f5ff;color:var(--ink);padding:12px 14px;border-radius:9px;border:1px solid #dfe2fb;font-size:14px}.zcs-empty-status{position:absolute;width:1px;height:1px;overflow:hidden}.zcs-preview{margin-top:20px;border-top:1px solid var(--line);padding-top:18px}.zcs-preview textarea{font-size:13px;margin-top:9px;background:#fafbfe}
          .zcs-sidebar{display:grid;gap:16px;min-width:0}.zcs-side-card{padding:23px}.zcs-side-card h2{font-size:21px}.zcs-side-card p,.zcs-side-card li{font-size:14px}.zcs-side-card p:last-child{margin-bottom:0}.zcs-resources{display:grid;list-style:none;padding:0;margin:0}.zcs-resources li+li{border-top:1px solid var(--line)}.zcs-resource{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:9px;align-items:center;padding:13px 0;color:var(--ink)!important}.zcs-resource strong{display:block;font-size:14px}.zcs-resource small{display:block;color:var(--muted);font-size:13px;line-height:1.45;margin-top:3px}.zcs-resource .zcs-arrow{color:var(--blue);font-weight:bold}.zcs-resource:hover strong{color:var(--blue)}.zcs-side-card ul:not(.zcs-resources){padding-left:19px;margin:10px 0 0;color:var(--muted)}.zcs-side-card ul:not(.zcs-resources) li{margin:7px 0}.zcs-legal{background:var(--soft)}
          .zcs-next{border:1px solid var(--line);background:var(--soft);border-radius:16px;padding:25px;margin-bottom:48px}.zcs-next h2{font-size:22px}.zcs-next p{margin:0;font-size:15px}.zcs-footer{border-top:1px solid var(--line);padding:23px 0;color:var(--muted);font-size:13px}.zcs-footer>.zcs-wrap{display:flex;justify-content:space-between;gap:14px;flex-wrap:wrap}.zcs-footer nav{display:flex;gap:15px;flex-wrap:wrap}
          @media(max-width:900px){.zcs-content{grid-template-columns:1fr;gap:20px}.zcs-sidebar{grid-template-columns:repeat(2,minmax(0,1fr))}.zcs-sidebar .zcs-legal{grid-column:1/-1}}
          @media(max-width:620px){.zcs-wrap{padding-left:18px;padding-right:18px}.zcs-hero{padding:25px 0 36px}.zcs-lead{font-size:17px}.zcs-content{padding-top:25px;padding-bottom:30px}.zcs-form-card,.zcs-side-card{padding:19px;border-radius:14px}.zcs-grid,.zcs-sidebar{grid-template-columns:1fr;gap:0}.zcs-sidebar{gap:14px}.zcs-actions .zcs-button{width:100%}.zcs-next{margin-bottom:30px;padding:20px}.zcs-page input:not([type=checkbox]),.zcs-page textarea,.zcs-page select{font-size:16px}}
        `}</style>
        <main id="contact-support-main">
          <section className="zcs-hero" aria-labelledby="zcs-title">
            <div className="zcs-wrap">
              <nav className="zcs-breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><a href="/help-center">Help Center</a><span aria-hidden="true">/</span><span aria-current="page">Contact Support</span></nav>
              <h1 id="zcs-title">Contact ZapDocs support</h1>
              <p className="zcs-lead">Need help with an account, loan document package, AI prelim import, or billing? Prepare a detailed request for our support team.</p>
              <div className="zcs-hero-links"><a href="/help-center">Browse the Help Center <span aria-hidden="true">→</span></a><a href="/demo">Request a product demo <span aria-hidden="true">→</span></a></div>
            </div>
          </section>
          <div className="zcs-wrap zcs-content">
            <SupportRequest />
            <aside className="zcs-sidebar" aria-label="Support resources">
              <section className="zcs-side-card">
                <h2>Find an answer</h2>
                <ul className="zcs-resources">{RESOURCES.map(resource => <li key={resource.href}><a className="zcs-resource" href={resource.href}><span><strong>{resource.title}</strong><small>{resource.description}</small></span><span className="zcs-arrow" aria-hidden="true">→</span></a></li>)}</ul>
              </section>
              <section className="zcs-side-card">
                <h2>Help us troubleshoot</h2>
                <ul><li>Describe what you expected and what actually happened.</li><li>Include the loan state, feature or document type.</li><li>For errors, include redacted error text and your browser.</li></ul>
                {HAS_EMAIL && <p style={{ marginTop: 16 }}>Support email: <a href={`mailto:${SUPPORT_EMAIL}`} style={{ overflowWrap: "anywhere" }}>{SUPPORT_EMAIL}</a></p>}
              </section>
              <section className="zcs-side-card zcs-legal">
                <h2>Legal and loan questions</h2>
                <p>ZapDocs support assists with software functionality, not legal advice, title verification, lending decisions or loan-specific compliance. Consult a qualified attorney or closing professional for transaction-specific questions.</p>
                <a href="/security" style={{ fontSize: 14, fontWeight: 750 }}>Security and privacy information →</a>
              </section>
            </aside>
          </div>
          <div className="zcs-wrap">
            <section className="zcs-next"><h2>What happens next?</h2><p>Review your prepared request and send it through your email application to the ZapDocs support contact. Keep any correspondence for reference and provide only redacted examples if additional information is requested.</p></section>
          </div>
        </main>
        <footer className="zcs-footer"><div className="zcs-wrap"><span>© {new Date().getFullYear()} ZapDocs</span><nav aria-label="Footer"><a href="/help-center">Help Center</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/accessibility">Accessibility</a></nav></div></footer>
      </div>
    </>
  );
}
