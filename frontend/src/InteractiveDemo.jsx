import { useEffect, useState } from "react";
import { useSiteSeo } from "./SiteSeo.js";

const STATES = {
  CA: { name: "California", security: "Deed of trust" },
  FL: { name: "Florida", security: "Mortgage" },
  TN: { name: "Tennessee", security: "Deed of trust" },
  TX: { name: "Texas", security: "Deed of trust" },
  GA: { name: "Georgia", security: "Security deed" },
};
const INITIAL = { state: "CA", amount: "500000", rate: "11", term: "12" };
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const money = value => usd.format(value);

/** Fictional, fixed-rate interest-only illustration; no production billing or loan APIs. */
export function calculateDemoLoan(amountInput, rateInput, termInput) {
  const amount = Number(amountInput);
  const rate = Number(rateInput);
  const term = Number(termInput);
  if (String(amountInput).trim() === "" || String(rateInput).trim() === "" ||
      !Number.isFinite(amount) || amount < 1000 || amount > 100000000 ||
      !Number.isFinite(rate) || rate < 0 || rate > 100 ||
      !Number.isInteger(term) || term < 1 || term > 120) return null;
  const monthlyInterest = Math.round(amount * rate / 1200 * 100) / 100;
  return {
    amount, rate, term, monthlyInterest,
    principalAtMaturity: amount,
    finalPayment: Math.round((amount + monthlyInterest) * 100) / 100,
    totalInterest: Math.round(monthlyInterest * term * 100) / 100,
  };
}

export default function InteractiveDemo() {
  const [fields, setFields] = useState(INITIAL);
  const [preview, setPreview] = useState(false);
  const [activeDoc, setActiveDoc] = useState("note");
  const state = STATES[fields.state];
  const loan = calculateDemoLoan(fields.amount, fields.rate, fields.term);
  const documents = [
    { id: "note", name: "Promissory note", desc: "Principal, rate, term and payment schedule." },
    { id: "security", name: state.security, desc: "State-specific collateral and parties." },
    { id: "package", name: "Package overview", desc: "Illustrative closing package contents." },
  ];
  const current = documents.find(doc => doc.id === activeDoc) || documents[0];

  useSiteSeo({
    title: "Interactive Loan Document Software Demo | ZapDocs",
    description: "Explore a fictional private lending loan, estimate interest-only payments and preview state-specific document workflows. No account required.",
    canonical: "https://zapdocs.app/interactive-demo",
    schemaJson: JSON.stringify({
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": "https://zapdocs.app/interactive-demo#webpage",
      name: "ZapDocs Interactive Demo",
      url: "https://zapdocs.app/interactive-demo",
      isPartOf: { "@id": "https://zapdocs.app/#website" },
      publisher: { "@id": "https://zapdocs.app/#organization" },
    }),
  });

  useEffect(() => { window.scrollTo(0, 0); }, []);
  function update(key, value) {
    setFields(old => ({ ...old, [key]: value }));
  }
  function reset() {
    setFields(INITIAL);
    setPreview(false);
    setActiveDoc("note");
  }
  function showPreview(event) {
    event.preventDefault();
    if (!loan) return;
    setPreview(true);
    setActiveDoc("note");
  }

  return <main className="zid">
    <style>{`
      .zid{--ink:#101333;--blue:#3823ee;--muted:#535e73;--line:#e0e5ee;--soft:#f4f6fb;background:#fff;color:var(--ink);font-family:Inter,system-ui,sans-serif;line-height:1.55}
      .zid *{box-sizing:border-box}.zid button,.zid input,.zid select{font:inherit}.zid a{color:var(--blue);text-decoration:none}.zid a:hover{text-decoration:underline}.zid :focus-visible{outline:3px solid #6587f5;outline-offset:3px}
      .zid-wrap{max-width:1240px;padding:0 28px;margin:auto}.zid-hero{padding:58px 0 34px;background:radial-gradient(ellipse at top,#e7e9ff 0,transparent 80%);text-align:center}
      .zid-kicker{font-size:12px;font-weight:800;letter-spacing:.11em;color:var(--blue);text-transform:uppercase;margin:0 0 10px}
      .zid h1{font-size:clamp(36px,5.2vw,59px);line-height:1.08;letter-spacing:-.045em;margin:0 auto 12px;max-width:830px}.zid-hero p{font-size:18px;max-width:670px;margin:0 auto;color:var(--muted)}
      .zid-shell{border:1px solid var(--line);border-radius:22px;overflow:hidden;box-shadow:0 16px 45px #1013330c;margin-bottom:28px}
      .zid-top{display:flex;justify-content:space-between;align-items:center;gap:12px;background:#fff;padding:15px 22px;border-bottom:1px solid var(--line)}.zid-brand{font-weight:800;display:flex;align-items:center;gap:8px}.zid-bolt{background:var(--blue);color:white;width:30px;height:30px;border-radius:8px;display:grid;place-items:center}
      .zid-tag{color:#3935ac;background:#eef1ff;padding:5px 10px;border-radius:7px;font-size:12px;font-weight:750}
      .zid-content{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.02fr);align-items:start;background:var(--soft)}
      .zid-left,.zid-right{min-width:0;padding:24px}.zid-right{border-left:1px solid var(--line)}
      .zid-panel{padding:22px;background:white;border:1px solid var(--line);border-radius:16px;min-width:0}.zid h2{font-size:22px;letter-spacing:-.025em;line-height:1.3;margin:0 0 5px}.zid h3{font-size:16px;margin:0 0 7px}
      .zid-sub{color:var(--muted);font-size:14px;margin:0 0 18px}.zid-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:15px}.zid-field{display:flex;flex-direction:column;gap:6px;min-width:0}.zid-field-wide{grid-column:1/-1}
      .zid-field label{font-weight:700;font-size:14px}.zid input,.zid select{width:100%;min-width:0;border:1px solid #cdd2e2;padding:12px;border-radius:9px;color:var(--ink);background:white;min-height:44px}.zid-hint{font-size:12px;color:var(--muted);margin:0}.zid-error{color:#a12727;background:#fff2f2;padding:12px;border-radius:8px;font-size:14px}
      .zid-metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:18px 0}.zid-metric{border:1px solid #e0e5ee;background:#f7f8ff;border-radius:10px;padding:12px;min-width:0}.zid-metric span{display:block;font-size:12px;color:var(--muted);line-height:1.3}.zid-metric strong{display:block;font-size:clamp(17px,2vw,24px);letter-spacing:-.035em;overflow-wrap:anywhere;margin-top:5px}.zid-metric.primary strong{color:#176b50}
      .zid-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:18px}.zid-btn{min-height:44px;display:inline-flex;align-items:center;justify-content:center;text-align:center;border:1px solid #d7dce8;background:#fff;color:var(--blue);padding:11px 16px;border-radius:999px;font-size:14px!important;font-weight:750;cursor:pointer;text-decoration:none!important}.zid-btn.primary{background:var(--blue);border-color:var(--blue);color:white}.zid-btn:disabled{opacity:.5;cursor:not-allowed}.zid-btn:hover:not(:disabled){filter:brightness(.96)}.zid-btn.fill{flex:1}
      .zid-document-list{display:grid;gap:8px;margin:16px 0}.zid-doc-option{display:flex;text-align:left;align-items:center;gap:11px;width:100%;border:1px solid var(--line);background:white;color:var(--ink);padding:12px;border-radius:10px;cursor:pointer;min-height:55px}.zid-doc-option[aria-pressed=true]{border-color:var(--blue);background:#f3f2ff}.zid-doc-option:disabled{cursor:default;opacity:.8}.zid-doc-icon{color:var(--blue);display:grid;place-items:center;background:#eceaff;width:34px;height:34px;flex:none;border-radius:7px}.zid-doc-option strong{display:block;font-size:14px}.zid-doc-option small{display:block;color:var(--muted);font-size:12px}.zid-doc-arrow{margin-left:auto;color:var(--muted)}
      .zid-paper-container{background:#e7e9f2;border-radius:12px;padding:18px;display:grid;place-items:center;min-width:0}.zid-paper{width:100%;min-height:300px;padding:26px 20px;background:white;border:1px solid #d9deea;box-shadow:0 5px 18px #11133313;position:relative;isolation:isolate;overflow:hidden;font-family:Georgia,serif;color:#22283b}.zid-watermark{position:absolute;inset:0;display:grid;place-items:center;transform:rotate(-30deg);color:#4530c31b;font:bold clamp(28px,5vw,54px) Inter,system-ui,sans-serif;pointer-events:none;z-index:-1;text-align:center}.zid-paper-kicker{text-align:center;font:700 10px Inter,system-ui,sans-serif;color:#5143bc;text-transform:uppercase;letter-spacing:.08em}.zid-paper h3{font-size:20px;text-align:center;margin:14px 0 18px}.zid-paper dl{margin:0}.zid-paper-row{display:grid;grid-template-columns:1fr 1.1fr;gap:8px;border-top:1px solid #dfe2ea;font-size:12px;padding:8px 0;overflow-wrap:anywhere}.zid-paper-row dt{font-weight:700}.zid-paper-row dd{margin:0;text-align:right}.zid-paper-note{font:11px/1.45 Inter,system-ui,sans-serif;color:#545b71;margin:15px 0 0}.zid-preview-empty{display:grid;place-items:center;text-align:center;min-height:208px;border:1px dashed #c7cce1;border-radius:12px;padding:25px;color:var(--muted);background:#fafaff;gap:10px}.zid-preview-empty svg{color:var(--blue)}
      .zid-disclaimer{font-size:12px;color:var(--muted);margin:13px 0 0}.zid-cta{display:flex;align-items:center;justify-content:space-between;gap:20px;background:#eef1ff;border:1px solid #dce2ff;border-radius:16px;padding:24px;margin:0 0 44px}.zid-cta p{color:var(--muted);margin:3px 0 0}.zid-cta .zid-actions{margin:0;flex-shrink:0}
      @media(max-width:900px){.zid-content{grid-template-columns:1fr}.zid-right{border-left:0;border-top:1px solid var(--line)}.zid-cta{align-items:flex-start;flex-direction:column}.zid-left,.zid-right{padding:18px}}
      @media(max-width:520px){.zid-wrap{padding:0 14px}.zid-hero{padding:35px 0 24px}.zid-hero p{font-size:16px}.zid-top{padding:12px 14px}.zid-left,.zid-right{padding:10px}.zid-panel{padding:15px}.zid-fields,.zid-metrics{grid-template-columns:1fr}.zid-paper-container{padding:10px}.zid-paper{padding:18px 12px}.zid-cta{padding:17px;margin-bottom:25px}.zid-cta .zid-actions,.zid-actions .fill{width:100%}.zid-brand{font-size:14px}.zid-tag{font-size:11px}}
    `}</style>
    <section className="zid-hero"><div className="zid-wrap">
      <p className="zid-kicker">Interactive product demo</p>
      <h1>Try ZapDocs with a sample loan.</h1>
      <p>Choose a state, customize fictional loan terms and see how your information flows into a state-specific document package. No account required.</p>
    </div></section>
    <div className="zid-wrap">
      <section className="zid-shell" aria-label="Interactive loan demonstration">
        <div className="zid-top"><span className="zid-brand"><span className="zid-bolt" aria-hidden="true">⚡</span> ZapDocs workspace</span><span className="zid-tag">Fictional demo</span></div>
        <div className="zid-content">
          <div className="zid-left">
            <form className="zid-panel" onSubmit={showPreview}>
              <h2>Loan information</h2>
              <p className="zid-sub">Explore a fixed-rate, interest-only loan. No real borrower details are needed.</p>
              <div className="zid-fields">
                <div className="zid-field zid-field-wide"><label htmlFor="zid-state">Property state</label><select id="zid-state" value={fields.state} onChange={e => update("state", e.target.value)}>{Object.entries(STATES).map(([code, item]) => <option key={code} value={code}>{item.name}</option>)}</select></div>
                <div className="zid-field"><label htmlFor="zid-amount">Loan amount ($)</label><input id="zid-amount" type="number" inputMode="decimal" min="1000" max="100000000" step="0.01" required value={fields.amount} onChange={e => update("amount", e.target.value)}/></div>
                <div className="zid-field"><label htmlFor="zid-rate">Annual interest (%)</label><input id="zid-rate" type="number" inputMode="decimal" min="0" max="100" step="0.01" required value={fields.rate} onChange={e => update("rate", e.target.value)}/></div>
                <div className="zid-field"><label htmlFor="zid-term">Term (months)</label><input id="zid-term" type="number" inputMode="numeric" min="1" max="120" step="1" required value={fields.term} onChange={e => update("term", e.target.value)}/></div>
                <div className="zid-field"><label htmlFor="zid-payment">Payment structure</label><input id="zid-payment" value="Interest only" readOnly/></div>
              </div>
              {loan ? <div className="zid-metrics" aria-live="polite">
                <div className="zid-metric primary"><span>Monthly interest</span><strong>{money(loan.monthlyInterest)}</strong></div>
                <div className="zid-metric"><span>Principal due at maturity</span><strong>{money(loan.principalAtMaturity)}</strong></div>
                <div className="zid-metric"><span>Final payment incl. interest</span><strong>{money(loan.finalPayment)}</strong></div>
                <div className="zid-metric"><span>Total scheduled interest</span><strong>{money(loan.totalInterest)}</strong></div>
              </div> : <p className="zid-error" role="status">Enter an amount from $1,000 to $100 million, an annual rate from 0% to 100%, and a whole-number term from 1 to 120 months.</p>}
              <p className="zid-hint">Assumes equal monthly interest payments, no principal reduction, no prepaid interest, no charges and no partial periods. Figures are illustrative, not a quote or statement of payoff.</p>
              <div className="zid-actions"><button type="submit" className="zid-btn primary fill" disabled={!loan}>Preview example package →</button><button type="button" className="zid-btn" onClick={reset}>Reset</button></div>
            </form>
          </div>
          <div className="zid-right">
            <section className="zid-panel" aria-labelledby="zid-package-title">
              <h2 id="zid-package-title">{state.name} document workflow</h2>
              <p className="zid-sub">Select an illustration after previewing the sample package.</p>
              <div className="zid-document-list">{documents.map(doc => <button key={doc.id} className="zid-doc-option" type="button" disabled={!preview || !loan} aria-pressed={preview && activeDoc === doc.id} onClick={() => setActiveDoc(doc.id)}>
                <span className="zid-doc-icon" aria-hidden="true"><svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" viewBox="0 0 24 24"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h4M9 12h6M9 16h6"/></svg></span><span><strong>{doc.name}</strong><small>{doc.desc}</small></span><span className="zid-doc-arrow" aria-hidden="true">›</span>
              </button>)}</div>
              {preview && loan ? <div className="zid-paper-container" aria-live="polite"><article className="zid-paper" aria-label={current.name + " fictional field illustration"}>
                <div className="zid-watermark" aria-hidden="true">SAMPLE ONLY</div>
                <div className="zid-paper-kicker">Fictional field illustration</div>
                <h3>{current.name}</h3>
                <dl>{(activeDoc === "security" ? [
                  ["State", state.name], ["Borrower", "Example Borrower LLC"], ["Lender", "Example Lender LLC"], ["Property", "Fictional sample property"], ["Secured principal", money(loan.amount)],
                  ["Security instrument", state.security],
                ] : activeDoc === "package" ? [
                  ["State", state.name], ["Promissory note", "Illustrated"], [state.security, "Illustrated"], ["Other documents", "Subject to state and loan eligibility"], ["Loan principal", money(loan.amount)],
                ] : [
                  ["Borrower", "Example Borrower LLC"], ["Lender", "Example Lender LLC"], ["Principal", money(loan.amount)], ["Annual interest", loan.rate.toFixed(2)+"%"], ["Term", loan.term+" months"], ["Monthly interest", money(loan.monthlyInterest)], ["Final payment", money(loan.finalPayment)],
                ]).map(([name,value]) => <div className="zid-paper-row" key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
                <p className="zid-paper-note">Not a generated document, legal template, or agreement for signature. Real document outputs require appropriate account access and qualified review.</p>
              </article></div> : <div className="zid-preview-empty"><svg width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h4M9 12h6M9 16h6"/></svg><strong>{loan ? "Your sample preview is ready to explore" : "Complete valid loan terms to continue"}</strong><span>Use the preview button to see how the sample fields are organized.</span></div>}
              <p className="zid-disclaimer">This public demo does not create loans, upload documents or generate legal agreements. Available production packages vary by state, transaction and access.</p>
            </section>
          </div>
        </div>
      </section>
      <section className="zid-cta">
        <div><h2>Ready to explore the real workspace?</h2><p>Compare plans or register for private lending document preparation.</p></div>
        <div className="zid-actions"><a className="zid-btn primary" href="/signup">Create account</a><a className="zid-btn" href="/pricing">View pricing</a><a className="zid-btn" href="/demo">Request beta access</a></div>
      </section>
      <p className="zid-disclaimer" style={{paddingBottom:24}}>ZapDocs provides document preparation software, not legal advice. <a href="/sample-documents">Browse sample document illustrations</a> or <a href="/supported-states">review supported states</a>.</p>
    </div>
  </main>;
}
