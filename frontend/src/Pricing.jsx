import { useEffect, useState } from "react";

const PLAN_DETAILS = [
  {id:"beta", tag:"Invitation only", name:"Beta", amount:0,
   desc:"Complimentary access for approved lending professionals.",
   features:["No card required", "No fixed expiration", "Owner approval required", "Optional paid upgrade"]},
  {id:"professional", tag:"Monthly subscription", name:"Professional",
   desc:"For lending professionals who want a paid ZapDocs subscription.",
   features:["Monthly Stripe subscription", "Loan document preparation workspace", "Saved loan records", "Manage billing in Stripe"]},
  {id:"business", tag:"Monthly subscription", name:"Business",
   desc:"A separate monthly subscription option for lending businesses.",
   features:["Monthly Stripe subscription", "Loan document preparation workspace", "Saved loan records", "Manage billing in Stripe"]},
];
const money = n => new Intl.NumberFormat("en-US", {
  style:"currency", currency:"USD", maximumFractionDigits:Number.isInteger(n)?0:2,
}).format(n);

export default function Pricing({ onLaunch, onHome }) {
  const [openFaq, setOpenFaq] = useState(null);
  const [volume, setVolume] = useState(10);
  const [benchmark, setBenchmark] = useState(500);
  const [billing, setBilling] = useState(null);
  const [pricingError, setPricingError] = useState("");
  const [selectedPlan, setSelectedPlan] = useState("professional");

  useEffect(() => {
    document.title = "ZapDocs Pricing | Beta and Monthly Subscriptions";
    window.scrollTo(0,0);
    let active = true;
    fetch("/api/billing/plans").then(async response => {
      const data = await response.json();
      if (!response.ok || !Array.isArray(data.plans)) throw new Error("Pricing unavailable.");
      if (active) setBilling(data);
    }).catch(() => { if (active) setPricingError("Current paid pricing is temporarily unavailable. Please check again later."); });
    return () => { active = false; };
  }, []);

  const paidPlans = (billing?.plans || []).filter(p =>
    (p.id === "professional" || p.id === "business") && Number.isInteger(p.amount) && p.amount > 0
  );
  const cards = PLAN_DETAILS.map(d => ({...d, ...(paidPlans.find(p=>p.id===d.id) || {})}));
  const plan = paidPlans.find(p=>p.id===selectedPlan) || paidPlans[0];
  const cost = plan ? plan.amount/100 : null;
  const live = billing?.mode === "live" && billing.checkout_enabled === true;
  const canCompare = live && cost !== null;
  const other = volume * benchmark;
  const savings = cost === null ? 0 : other - cost;
  const max = Math.max(other, cost || 0, 1);
  const signup = () => window.location.assign("/signup");
  const betaSignup = () => window.location.assign("/beta");
  const signIn = () => onLaunch ? onLaunch() : window.location.assign("/app");
  return <div className="zp-page">
    <style>{`
      .zp-page{--ink:#0b1d2c;--navy:#0a2238;--blue:#3f6df6;--muted:#5f6f7c;--line:#dbe2e8;min-height:100vh;background:#f7f8f6;color:var(--ink);font-family:Inter,system-ui,sans-serif;line-height:1.5}
      .zp-page *{box-sizing:border-box}.zp-page button,.zp-page input{font:inherit}.zp-page button{cursor:pointer}.zp-page a{color:#2d55cf}.zp-wrap{max-width:1220px;margin:auto;padding:0 28px}.zp-btn{border:1px solid var(--line);background:white;color:var(--ink);border-radius:999px;padding:12px 20px;font-weight:750!important;text-decoration:none;display:inline-block;text-align:center}.zp-primary{background:var(--blue);color:white!important;border-color:var(--blue)}.zp-btn:hover:not(:disabled){filter:brightness(.96)}.zp-btn:disabled{cursor:not-allowed;opacity:.5}.zp-calc select{max-width:100%;padding:10px 12px;border-radius:8px;border:1px solid #c9d4dd;background:white;color:var(--ink);font:inherit}.zp-page :focus-visible{outline:3px solid #7ca4ff;outline-offset:4px}.zp-hero{text-align:center;padding:78px 0 42px;background:radial-gradient(ellipse at 50% 0%,#dce9ff 0,transparent 65%)}.zp-kicker{font-size:12px;text-transform:uppercase;letter-spacing:.11em;font-weight:800;color:#3155c2}.zp-hero h1{font-size:clamp(42px,6vw,76px);line-height:1;letter-spacing:-.06em;margin:16px auto;max-width:900px}.zp-hero p{max-width:680px;margin:20px auto;color:var(--muted);font-size:18px}.zp-beta{display:flex;justify-content:space-between;align-items:center;gap:24px;padding:24px 30px;border:1px solid #cbdcd7;background:#eaf5ef;border-radius:20px;margin-bottom:30px}.zp-beta h2{margin:0 0 4px;font-size:24px}.zp-beta p{margin:0;color:#415d55}.zp-plans{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}.zp-plan{background:white;border:1px solid var(--line);border-radius:22px;padding:30px;display:flex;flex-direction:column;position:relative}.zp-plan.featured{border:1px solid var(--line);box-shadow:0 12px 32px #0a22380b}.zp-plan h2{font-size:22px;margin:0}.zp-price{font-size:54px;letter-spacing:-.055em;font-weight:800;line-height:1.2;margin:18px 0 4px}.zp-price small{font-size:14px;color:var(--muted);letter-spacing:0;font-weight:500}.zp-plan p{color:var(--muted);min-height:48px}.zp-plan ul{list-style:none;padding:20px 0;margin:0;border-top:1px solid var(--line);flex:1}.zp-plan li{margin:12px 0;font-size:14px}.zp-plan li::before{content:'✓';color:#23865a;font-weight:800;margin-right:9px}.zp-tag{font-size:11px;font-weight:800;color:#3155c2;text-transform:uppercase;letter-spacing:.08em;margin-bottom:10px}.zp-enterprise{display:flex;justify-content:space-between;align-items:center;gap:20px;padding:24px 0;color:var(--muted)}.zp-enterprise strong{color:var(--ink)}.zp-section{padding:65px 0}.zp-section h2{font-size:clamp(30px,4vw,50px);line-height:1.1;letter-spacing:-.045em;margin:10px 0 16px}.zp-calc{background:var(--navy);color:white;border-radius:26px;padding:36px;display:grid;grid-template-columns:1fr 1fr;gap:40px}.zp-calc .zp-kicker{color:#a9c1ff}.zp-calc p{color:#c4d2dd}.zp-calc label{display:block;font-weight:700;margin:20px 0 8px}.zp-calc input[type=range]{width:100%;accent-color:#91b1ff}.zp-calc input[type=number]{width:150px;padding:10px 12px;border-radius:8px;border:1px solid #c9d4dd;background:white;color:var(--ink)}.zp-range-labels,.zp-bar-label{display:flex;justify-content:space-between;gap:10px}.zp-range-labels{font-size:12px;color:#b8c7d2}.zp-results{background:#fff;border-radius:18px;padding:25px;color:var(--ink);align-self:center;min-width:0}.zp-track{height:19px;background:#edf1f6;border-radius:5px;overflow:hidden;margin:8px 0 20px}.zp-fill{height:100%;border-radius:5px;transition:width .2s;background:var(--blue)}.zp-fill.other{background:#9daebc}.zp-saving{font-size:38px;font-weight:800;letter-spacing:-.04em;color:#176b50;margin:8px 0}.zp-saving.negative{color:var(--ink)}.zp-results small{color:var(--muted)}.zp-footnote{font-size:12px;color:var(--muted);line-height:1.7;margin:16px 0}.zp-table-wrap{overflow-x:auto;border:1px solid var(--line);border-radius:18px;background:white}.zp-table{border-collapse:collapse;width:100%;min-width:530px;text-align:left}.zp-table th,.zp-table td{padding:18px;border-bottom:1px solid var(--line)}.zp-table tr:last-child td{border-bottom:0}.zp-table thead{background:#eef2f6}.zp-faq{max-width:850px;margin:auto}.zp-faq details{border-bottom:1px solid var(--line);padding:19px 0}.zp-faq summary{cursor:pointer;font-weight:750}.zp-faq p{color:var(--muted)}.zp-footer{border-top:1px solid var(--line);padding:28px 0;color:var(--muted);font-size:13px}.zp-footer .zp-wrap{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap}.zp-footer a{margin-left:12px}
      @media(max-width:850px){.zp-plans,.zp-calc{grid-template-columns:1fr}.zp-plan p{min-height:0}.zp-hero{padding-top:48px}.zp-beta,.zp-enterprise{align-items:flex-start;flex-direction:column}.zp-calc{padding:24px;gap:22px}}@media(max-width:480px){.zp-wrap{padding:0 16px}.zp-plan,.zp-beta{padding:22px}.zp-results{padding:18px}.zp-section{padding:44px 0}}

      /* Interactive pricing cards: no layout shift, with keyboard support. */
      .zp-plan{transition:transform .24s ease,box-shadow .24s ease,border-color .24s ease;isolation:isolate}
      .zp-plan .zp-btn{transition:background-color .24s ease,color .24s ease,border-color .24s ease,box-shadow .24s ease}
      .zp-plan:focus-within{border-color:var(--line);box-shadow:0 18px 42px rgba(40,76,180,.15)}
      @media(hover:hover) and (pointer:fine){
        .zp-plan:hover{transform:translateY(-8px);border-color:var(--line);box-shadow:0 22px 48px rgba(40,76,180,.17);z-index:1}
        .zp-plan:hover .zp-btn:not(:disabled){background:var(--blue);color:white;border-color:var(--blue);box-shadow:0 6px 16px rgba(63,109,246,.18)}
      }
      @media(prefers-reduced-motion:reduce){.zp-plan,.zp-plan .zp-btn{transition:none}.zp-plan:hover{transform:none}}

      /* Refined comparison table */
      .zp-table-wrap{border-radius:22px;box-shadow:0 12px 36px #0a22380b}
      .zp-table{min-width:620px;font-variant-numeric:tabular-nums}
      .zp-table thead{background:var(--navy);color:white}
      .zp-table th{font-size:13px;letter-spacing:.025em;font-weight:700;padding:20px 24px}
      .zp-table td{padding:20px 24px;transition:background-color .2s ease}
      .zp-table tbody tr:nth-child(even){background:#f8fafc}
      .zp-table tbody td:nth-child(3){background:#edf3ff;color:#234fce}
      .zp-table thead th:nth-child(3){background:#315bd8}
      .zp-table tbody tr:hover td{background:#eef4ff}
      .zp-table tbody tr:hover td:nth-child(3){background:#dfeaff}
      .zp-volume-chip{display:inline-grid;place-items:center;min-width:38px;height:34px;padding:0 10px;border-radius:9px;background:#edf1f6;font-weight:750}
      .zp-difference{display:inline-block;background:#e5f4ec;color:#176b50;border-radius:8px;padding:7px 12px;font-weight:750;white-space:nowrap}
      .zp-difference.negative{background:#fff0ed;color:#a33b29}
      /* Accessible animated FAQ cards */
      .zp-faq{max-width:900px}
      .zp-faq>.zp-kicker,.zp-faq>h2{text-align:center}
      .zp-faq>h2{margin-bottom:32px}
      .zp-faq-card{background:white;border:1px solid var(--line);border-radius:16px;margin:12px 0;box-shadow:0 4px 14px #0a223805;transition:border-color .25s,box-shadow .25s}
      .zp-faq-card:hover,.zp-faq-card.is-open{border-color:#a6baff;box-shadow:0 8px 24px #3452eb0d}
      .zp-faq-toggle{display:flex;align-items:center;justify-content:space-between;gap:18px;width:100%;padding:20px 24px;text-align:left;background:transparent;border:0;color:var(--ink);font-weight:750!important;border-radius:16px}
      .zp-faq-icon{display:grid;place-items:center;width:34px;height:34px;flex-shrink:0;border-radius:50%;background:#edf3ff;color:#315bd8;transition:transform .3s ease,background .3s ease,color .3s ease}
      .zp-faq-card.is-open .zp-faq-icon{transform:rotate(180deg);background:var(--blue);color:white}
      .zp-faq-answer{display:grid;grid-template-rows:0fr;opacity:0;transition:grid-template-rows .32s ease,opacity .25s ease;visibility:hidden;transition-property:grid-template-rows,opacity,visibility}
      .zp-faq-card.is-open .zp-faq-answer{grid-template-rows:1fr;opacity:1;visibility:visible}
      .zp-faq-answer>div{overflow:hidden;min-height:0}
      .zp-faq-answer p{margin:0 24px 24px;padding-top:2px;line-height:1.7}
      @media(max-width:480px){.zp-faq-toggle{padding:16px}.zp-faq-answer p{margin:0 16px 18px}.zp-table th,.zp-table td{padding:16px}}
      @media(prefers-reduced-motion:reduce){.zp-faq-card,.zp-faq-answer,.zp-faq-icon,.zp-table td{transition:none}}

      /* Floating recommendation badge */
      .zp-plans{padding-top:18px}
      .zp-plan{overflow:visible}
      .zp-value-badge{position:absolute;top:0;left:50%;transform:translate(-50%,-50%);display:inline-flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#16834b,#08713b);color:#fff;border:2px solid #fff;border-radius:999px;padding:7px 20px;font-size:11px;font-weight:800;letter-spacing:.09em;text-transform:uppercase;white-space:nowrap;line-height:1.4;box-shadow:0 5px 15px #16834b35;z-index:2}
      @media(max-width:850px){.zp-plans{gap:30px}}
    `}</style>
    <section className="zp-hero"><div className="zp-wrap"><h1>Built for lenders.<br/>Choose your plan.</h1><p>Start with approved Beta access or choose a monthly ZapDocs subscription.</p></div></section>
    <main className="zp-wrap">
      {pricingError && <div className="zp-beta" role="alert"><p>{pricingError}</p></div>}
      {!billing && !pricingError && <div className="zp-beta" role="status"><p>Checking available plans…</p></div>}
      {billing && !live && <div className="zp-beta"><div><h2>{billing.mode==="test"?"Stripe test mode":"Paid checkout is not open yet"}</h2><p>{billing.mode==="test"?"Paid prices in this environment are test prices, not live offers.":"New paid subscriptions are currently paused. Invited Beta members can still register."}</p></div><a href="/beta" className="zp-btn">Beta enrollment</a></div>}
      <section className="zp-plans" aria-label="ZapDocs subscription plans">
        {cards.map(p=>{
          const isBeta = p.id==="beta";
          const available = isBeta || (live && Number.isInteger(p.amount));
          return <article className={`zp-plan${isBeta?" featured":""}`} key={p.id}>
            <div className="zp-tag">{p.tag}</div><h2>{p.name}</h2>
            <div className="zp-price" style={Number.isInteger(p.amount)?undefined:{fontSize:30}}>{Number.isInteger(p.amount)?money(p.amount/100):"Not available"}{Number.isInteger(p.amount)&&<small> / month</small>}</div>
            <p>{p.desc}</p><ul>{p.features.map(f=><li key={f}>{f}</li>)}</ul>
            <button type="button" className={`zp-btn${isBeta?" zp-primary":""}`} disabled={!available} onClick={isBeta?betaSignup:signup}>{isBeta?"Join with an invitation":available?"Create account & subscribe":"Paid checkout unavailable"}</button>
          </article>;
        })}
      </section>
      <div className="zp-enterprise"><div><strong>Already registered?</strong><br/>Manage your subscription or upgrade from Settings → Billing.</div><button type="button" className="zp-btn" onClick={signIn}>Sign in</button></div>
      {canCompare && <>
        <section className="zp-section" aria-labelledby="zp-compare"><div className="zp-calc">
          <div><div className="zp-kicker">Cost comparison</div><h2 id="zp-compare">Compare monthly document costs.</h2><p>Use a quoted per-package rate to compare it with your selected ZapDocs monthly subscription.</p>
          <label htmlFor="zp-compare-plan">ZapDocs subscription</label>
          <select id="zp-compare-plan" value={plan.id} onChange={e=>setSelectedPlan(e.target.value)}>{paidPlans.map(p=><option value={p.id} key={p.id}>{p.label} — {money(p.amount/100)}/month</option>)}</select>
          <label htmlFor="zp-volume">Monthly loan packages: {volume}</label><input id="zp-volume" type="range" min="1" max="25" step="1" value={volume} onChange={e=>setVolume(Number(e.target.value))}/><div className="zp-range-labels"><span>1</span><span>10</span><span>25</span></div>
          <label htmlFor="zp-rate">Your quoted rate per package ($)</label><input id="zp-rate" type="number" min="0" max="100000" value={benchmark} onChange={e=>setBenchmark(Math.max(0,Math.min(100000,Number(e.target.value)||0)))}/></div>
          <div className="zp-results" aria-live="polite"><div className="zp-bar-label"><strong>Per-package provider</strong><strong>{money(other)}</strong></div><div className="zp-track"><div className="zp-fill other" style={{width:`${other/max*100}%`}}/></div><div className="zp-bar-label"><strong>ZapDocs · {plan.label}</strong><strong>{money(cost)}</strong></div><div className="zp-track"><div className="zp-fill" style={{width:`${cost/max*100}%`}}/></div><small>{savings>=0?"Illustrative monthly savings":"Illustrative additional monthly cost"}</small><div className={`zp-saving${savings<0?" negative":""}`}>{money(Math.abs(savings))}</div><small>{savings>=0?"Annualized savings":"Annualized additional cost"}: {money(Math.abs(savings)*12)} at constant volume.</small></div></div>
          <p className="zp-footnote">The default $500 rate is illustrative, not a current provider quote. The comparison uses the actual configured monthly Stripe price and assumes the quoted rate applies to every package. It excludes taxes, usage limits, extra services and other fees. Confirm plan eligibility and document scope; the illustration is not a guarantee of savings.</p>
        </section>
        <section aria-label="Illustrative monthly costs"><div className="zp-kicker">Side by side</div><h2>Compare monthly costs</h2>
          <div className="zp-table-wrap"><table className="zp-table"><thead><tr><th>Monthly packages</th><th>Per-package provider</th><th>ZapDocs · {plan.label}</th><th>Monthly difference</th></tr></thead><tbody>{[1,5,10,15,25].map(n=><tr key={n}><td><span className="zp-volume-chip">{n}</span></td><td>{money(n*benchmark)}</td><td><strong>{money(cost)}</strong></td><td><span className={`zp-difference${n*benchmark-cost<0?" negative":""}`}>{money(n*benchmark-cost)}</span></td></tr>)}</tbody></table></div>
          <p className="zp-footnote">Uses the editable benchmark above. Positive differences indicate lower illustrative ZapDocs subscription cost. This is not a comparison of equivalent features or legal services.</p>
        </section>
      </>}
      <section className="zp-section zp-faq"><div className="zp-kicker">Frequently asked questions</div><h2>Pricing questions, answered.</h2>{[["How does Beta access work?","Beta is invite-only and free, with no payment card or fixed expiration. ZapDocs must approve your confirmed account. You can voluntarily upgrade to a paid subscription at any time."],["How do I subscribe?","Create an account, sign in and choose an available paid plan from Settings → Billing. Checkout and recurring payments are handled through Stripe."],["Can I cancel a subscription?","Go to Settings → Billing to manage payments or cancel through the Stripe customer portal. Complimentary Beta approval is separate from any recurring payment."],["Which states are supported?","The current document workflows focus on California and Florida."],["Do generated documents replace legal review?","No. ZapDocs is a document automation tool, not a law firm. Generated documents should be independently reviewed by qualified counsel before use. During Beta, use fictional or redacted data."]].map(([q,a],i)=><div className={`zp-faq-card${openFaq===i?" is-open":""}`} key={q}><button type="button" className="zp-faq-toggle" aria-expanded={openFaq===i} aria-controls={`zp-faq-answer-${i}`} id={`zp-faq-question-${i}`} onClick={()=>setOpenFaq(openFaq===i?null:i)}><span>{q}</span><span className="zp-faq-icon" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg></span></button><div id={`zp-faq-answer-${i}`} role="region" aria-labelledby={`zp-faq-question-${i}`} aria-hidden={openFaq!==i} className="zp-faq-answer"><div><p>{a}</p></div></div></div>)}</section>
    </main><footer className="zp-footer"><div className="zp-wrap"><span>© 2026 ZapDocs · Loan document automation</span><nav aria-label="Legal"><a href="/terms">Terms</a><a href="/privacy">Privacy</a><a href="/accessibility">Accessibility</a></nav></div></footer>
  </div>;
}
