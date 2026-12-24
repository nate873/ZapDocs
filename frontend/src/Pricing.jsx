import { useEffect, useState } from "react";
import { useSiteSeo } from "./SiteSeo.js";

// Proposed commercial pricing from the ZapDocs Pricing & FAQ guide.
// A plan is purchasable only when the existing billing API confirms live checkout.
const PLANS = [
  { id: "pay_as_you_go", name: "Pay As You Go", rate: 99, limit: null, unit: "package",
    audience: "For occasional transactions.", features: ["One new loan document package per purchase", "No monthly subscription under the proposed plan"] },
  { id: "professional", name: "Professional", rate: 399, limit: 10, unit: "month",
    audience: "For active, independent lenders.", features: ["Saved loan records", "Loan document preparation workspace"] },
  { id: "business", name: "Business", rate: 799, limit: 25, unit: "month",
    audience: "For higher-volume lending teams.", features: ["Saved loan records", "Loan document preparation workspace"] },
];

const FAQ = [
  ["How does Beta access work?", "Approved lending professionals receive complimentary, invitation-only beta access. No card is required. Request access or discuss your eligibility with ZapDocs. Use fictional or redacted loan examples while testing."],
  ["How does Pay As You Go work?", "The proposed option is $99 per new loan document package with no monthly subscription. It is not available for purchase until ZapDocs enables live checkout for this plan. Confirm package scope and final purchase terms before paying."],
  ["How do Professional and Business differ?", "The proposed Professional plan is $399 per month for up to 10 new loan packages; Business is $799 per month for up to 25. When live pricing is available, the cards show the configured prices and any confirmed monthly allowance. Your applicable agreement governs final terms."],
  ["What if I need more than 25 packages per month?", "Contact ZapDocs to discuss higher-volume requirements. Enterprise pricing, overages and additional fees are subject to confirmation."],
  ["Can I change a loan after creating it?", "Saved loan records can be edited and affected documents regenerated where supported. Commercial revision, redraw and billing policies depend on your applicable agreement."],
  ["How will I be billed?", "Available paid plans are managed through Settings → Billing after account access. Commercial payment methods, billing policies, overages and treatment of canceled transactions should be confirmed before paid access begins. The checkout and signed agreement govern your fees and terms."],
  ["Can I cancel or change my subscription?", "For an active subscription, open Settings → Billing to view available management options. Confirm timing, renewal, cancellation and any applicable fees under your agreement."],
  ["What do I need to get started?", "Request a complimentary demo or beta access. Coordinate account access with ZapDocs, complete the client intake form and review and sign the applicable license agreement when required for onboarding."],
  ["Can I integrate my LOS or customize documents?", "Discuss your requirements with ZapDocs. Specific integrations and custom template work are not promised by the published pricing guide."],
  ["Which states are supported?", "Available document workflows are listed for California, Florida, Tennessee, Texas and Georgia. Scope varies by state and transaction. Review the supported-states guide and confirm the documents needed for your transaction."],
  ["Do documents replace legal review?", "No. ZapDocs is a document automation tool, not a law firm. Have qualified counsel review the generated documents and transaction terms before use."],
];
const currency = value => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2, minimumFractionDigits: Number.isInteger(value) ? 0 : 2 }).format(value);

function configuredPlan(data, proposed) {
  if (data?.mode !== "live" || data?.checkout_enabled !== true || !Array.isArray(data.plans)) return null;
  const plan = data.plans.find(item => item && item.id === proposed.id);
  if (!plan || !Number.isSafeInteger(plan.amount) || plan.amount <= 0) return null;
  if (proposed.id === "pay_as_you_go" && plan.billing_type !== "payment") return null;
  if (proposed.id !== "pay_as_you_go" && plan.billing_type && plan.billing_type !== "subscription") return null;
  if (plan.currency && String(plan.currency).toLowerCase() !== "usd") return null;
  if (plan.enabled === false || plan.available === false) return null;
  return plan;
}

export function resolvePricingPlans(data) {
  return PLANS.map(proposed => {
    const live = configuredPlan(data, proposed);
    const limit = live
      ? (Number.isSafeInteger(live.monthly_limit) && live.monthly_limit > 0 ? live.monthly_limit : null)
      : proposed.limit;
    return { ...proposed, rate: live ? live.amount / 100 : proposed.rate,
      limit: proposed.id === "pay_as_you_go" ? null : limit, live: Boolean(live),
      proposedLimit: proposed.limit };
  });
}

export function estimatePlanCost(plan, volume) {
  if (!plan || !Number.isSafeInteger(volume) || volume < 1) return null;
  if (plan.id === "pay_as_you_go") return plan.rate * volume;
  if (!Number.isSafeInteger(plan.limit) || volume > plan.limit) return null;
  return plan.rate;
}

export default function Pricing({ onLaunch }) {
  const [billing, setBilling] = useState(null);
  const [status, setStatus] = useState("loading");
  const [volume, setVolume] = useState(5);
  const [benchmark, setBenchmark] = useState("");
  const [selectedPlan, setSelectedPlan] = useState("professional");

  useSiteSeo({
    title: "ZapDocs Pricing | Loan Document Software for Private Lenders",
    description: "Compare ZapDocs beta access and proposed per-package and monthly loan document pricing for private lenders. See plan availability and package allowances.",
    canonical: "https://zapdocs.app/pricing",
    schemaJson: JSON.stringify({ "@context": "https://schema.org", "@type": "WebPage", "@id": "https://zapdocs.app/pricing#webpage", name: "ZapDocs Pricing", url: "https://zapdocs.app/pricing", isPartOf: { "@id": "https://zapdocs.app/#website" }, publisher: { "@id": "https://zapdocs.app/#organization" } })
  });

  useEffect(() => {
    window.scrollTo(0, 0);
    const controller = new AbortController();
    let active = true;
    const timeout = setTimeout(() => controller.abort(), 10000);
    fetch("/api/billing/plans", { signal: controller.signal, cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error("Pricing unavailable");
        const data = await response.json();
        if (!Array.isArray(data.plans)) throw new Error("Invalid billing response");
        if (active) { setBilling(data); setStatus("ready"); }
      })
      .catch(() => { if (active) setStatus("error"); })
      .finally(() => clearTimeout(timeout));
    return () => { active = false; clearTimeout(timeout); controller.abort(); };
  }, []);

  const plans = resolvePricingPlans(billing);
  const selected = plans.find(plan => plan.id === selectedPlan) || plans[1];
  const costs = plans.map(plan => ({ ...plan, total: estimatePlanCost(plan, volume) }));
  const cost = estimatePlanCost(selected, volume);
  const hasBenchmark = benchmark.trim() !== "" && Number.isFinite(Number(benchmark)) && Number(benchmark) >= 0;
  const quoted = hasBenchmark ? Number(benchmark) * volume : null;
  const difference = cost !== null && quoted !== null ? quoted - cost : null;
  const signIn = () => onLaunch ? onLaunch() : window.location.assign("/app");
  const hasLive = plans.some(plan => plan.live);
  const signUp = <a className="zpp-button" href="/beta">Join with an invitation</a>;

  return <div className="zpp">
    <style>{`
      .zpp{--ink:#101333;--blue:#3823ee;--muted:#535e73;--line:#e0e5ee;--soft:#f4f6fb;color:var(--ink);background:white;font-family:Inter,system-ui,sans-serif;line-height:1.55;min-height:100vh}
      .zpp *{box-sizing:border-box}.zpp button,.zpp input,.zpp select{font:inherit}.zpp a{color:var(--blue);text-decoration:none}.zpp a:hover{text-decoration:underline}.zpp :focus-visible{outline:3px solid #6587f5;outline-offset:4px}
      .zpp-wrap{max-width:1240px;margin:auto;padding:0 28px}.zpp-hero{background:radial-gradient(ellipse at top,#e7e9ff 0,transparent 75%);text-align:center;padding:72px 0 42px}
      .zpp-kicker{text-transform:uppercase;color:var(--blue);font-size:12px;font-weight:800;letter-spacing:.11em;margin:0 0 12px}
      .zpp h1{font-size:clamp(38px,5.7vw,66px);line-height:1.05;letter-spacing:-.055em;max-width:850px;margin:0 auto 18px}.zpp-hero p{max-width:730px;margin:auto;color:var(--muted);font-size:19px}
      .zpp-beta{display:flex;align-items:center;justify-content:space-between;gap:25px;padding:24px 28px;margin:0 0 20px;background:#eef1ff;border:1px solid #dce2ff;border-radius:18px}.zpp-beta h2{font-size:25px;margin:0 0 4px}.zpp-beta p{margin:0;color:var(--muted)}.zpp-beta .zpp-right{display:flex;gap:12px;flex-wrap:wrap}
      .zpp-button{border:1px solid #d7dce8;background:white;color:var(--blue);border-radius:999px;padding:12px 18px;font-weight:750!important;font-size:14px!important;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;text-decoration:none!important;text-align:center;min-height:46px}
      .zpp-button.primary{background:var(--blue);border-color:var(--blue);color:white}.zpp-button:hover{filter:brightness(.97)}
      .zpp-status{font-size:14px;line-height:1.55;margin:20px 0;color:var(--muted)}.zpp-status strong{color:var(--ink)}
      .zpp-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}.zpp-card{border:1px solid var(--line);border-radius:20px;padding:25px;background:#fff;display:flex;flex-direction:column;min-width:0}.zpp-card.featured{border:2px solid #7164f6;padding:24px;box-shadow:0 12px 35px #3823ee12}.zpp-card h2{font-size:25px;line-height:1.3;margin:10px 0 0}.zpp-tag{align-self:flex-start;border-radius:6px;background:#eef1ff;color:#3935ac;padding:4px 9px;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.05em}
      .zpp-price{font-size:clamp(38px,4.3vw,52px);font-weight:850;letter-spacing:-.05em;line-height:1.2;margin:16px 0 3px}.zpp-price small{font-size:14px;font-weight:550;color:var(--muted);letter-spacing:normal}.zpp-card>p{color:var(--muted);margin:10px 0 17px;min-height:48px}.zpp-card ul{list-style:none;padding:17px 0;margin:0;border-top:1px solid var(--line);flex:1}.zpp-card li{display:flex;gap:9px;align-items:baseline;margin:10px 0;font-size:15px}.zpp-card li::before{content:'✓';color:#20764b;font-weight:800}.zpp-card .zpp-button{width:100%;margin-top:8px}
      .zpp-note{font-size:13px;color:var(--muted);margin:14px 0;line-height:1.65}.zpp-enterprise{display:flex;align-items:center;justify-content:space-between;gap:20px;padding:24px 0;border-bottom:1px solid var(--line)}.zpp-enterprise strong{display:block;font-size:17px}.zpp-enterprise p{margin:5px 0;color:var(--muted)}
      .zpp-section{padding:56px 0}.zpp-section h2{font-size:clamp(28px,3.4vw,42px);line-height:1.15;letter-spacing:-.035em;margin:0 0 16px}
      .zpp-calculator{background:#121533;border-radius:22px;padding:32px;color:white;display:grid;grid-template-columns:1fr 1fr;gap:28px}.zpp-calculator p{color:#d5d8ed;margin:0 0 20px}.zpp-calculator label{display:block;font-weight:750;margin:16px 0 7px}.zpp-calculator input[type=range]{width:100%;accent-color:#a7a3ff}.zpp-calculator input[type=number],.zpp-calculator select{display:block;max-width:100%;width:100%;background:white;border:1px solid #cdd2e2;color:#101333;padding:10px 12px;border-radius:8px}
      .zpp-results{border-radius:14px;background:white;color:var(--ink);padding:22px;align-self:stretch;min-width:0}.zpp-results p{color:var(--muted);margin:0 0 10px}.zpp-results strong.zpp-result-price{display:block;font-size:35px;letter-spacing:-.035em;margin:4px 0 12px}.zpp-result-row{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-top:1px solid var(--line);font-size:14px}.zpp-result-row strong{text-align:right}.zpp-difference{color:#176b50}.zpp-difference.higher{color:#955120}.zpp-faq{max-width:860px;margin:auto}.zpp-faq details{padding:0;margin:12px 0;background:white;border:1px solid var(--line);border-radius:13px;overflow:hidden}.zpp-faq summary{cursor:pointer;font-weight:750;padding:18px 20px}.zpp-faq details[open] summary{color:var(--blue);background:#f5f5ff}.zpp-faq details p{color:var(--muted);padding:0 20px;margin:14px 0 20px}.zpp-faq a{text-decoration:underline}
      .zpp-footer{border-top:1px solid var(--line);padding:26px 0;font-size:13px;color:var(--muted)}.zpp-footer .zpp-wrap{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}.zpp-footer nav{display:flex;flex-wrap:wrap;gap:15px}.zpp-final{display:flex;align-items:center;justify-content:space-between;gap:20px;background:var(--soft);padding:24px;border-radius:15px;margin:12px 0 55px}.zpp-final p{margin:3px 0;color:var(--muted)}
      @media(max-width:900px){.zpp-grid{grid-template-columns:1fr}.zpp-card>p{min-height:0}.zpp-calculator{grid-template-columns:1fr}}@media(max-width:640px){.zpp-wrap{padding:0 18px}.zpp-hero{padding:45px 0 30px}.zpp-beta,.zpp-enterprise,.zpp-final{align-items:flex-start;flex-direction:column}.zpp-calculator{padding:20px}.zpp-section{padding:35px 0}.zpp-beta .zpp-right{width:100%}.zpp-card{padding:21px}.zpp-card.featured{padding:20px}}
    `}</style>
    <section className="zpp-hero"><div className="zpp-wrap">
      <div className="zpp-kicker">ZapDocs pricing</div>
      <h1>Flexible pricing for private lenders.</h1>
      <p>Choose the document package option that fits your monthly loan volume. Start with complimentary beta access or explore commercial pricing.</p>
    </div></section>
    <main className="zpp-wrap">
      <section className="zpp-beta" aria-labelledby="zpp-beta-title">
        <div><div className="zpp-kicker">Invitation only</div><h2 id="zpp-beta-title">Beta · Free</h2>
          <p>Complimentary access for approved lending professionals. No card required.</p></div>
        <div className="zpp-right"><a className="zpp-button primary" href="/demo">Request beta access</a>{signUp}</div>
      </section>
      <div className="zpp-status" role="status">
        {status === "loading" ? "Checking live plan availability. Listed estimates are proposed until confirmed."
          : status === "error" ? "We could not verify live checkout. Proposed prices are shown; contact ZapDocs to confirm availability."
          : hasLive ? "Plans marked Available use current configured pricing. Other plans show proposed commercial rates and are not open for purchase."
          : "Paid checkout is not currently confirmed as live. All commercial rates below are proposed and subject to confirmation."}
      </div>
      <section className="zpp-grid" aria-label="Commercial plans">
        {plans.map(plan => <article key={plan.id} className={`zpp-card${plan.id === "professional" ? " featured" : ""}`}>
          <span className="zpp-tag">{plan.live ? "Available" : "Proposed pricing"}</span>
          <h2>{plan.name}</h2>
          <div className="zpp-price">{currency(plan.rate)}<small> / {plan.unit === "month" ? "month" : "new package"}</small></div>
          <p>{plan.audience}</p>
          <ul>
            {plan.id !== "pay_as_you_go" && <li>{plan.limit !== null ? `Up to ${plan.limit} new loan packages per month` : `Planned allowance: up to ${plan.proposedLimit} new packages/month; confirm current allowance`}</li>}
            {plan.features.map(feature => <li key={feature}>{feature}</li>)}
          </ul>
          <a href={plan.live ? "/signup" : "/demo"} className={`zpp-button${plan.id === "professional" ? " primary" : ""}`}>
            {plan.live ? "Create account & view billing" : "Discuss this plan"}
          </a>
          {plan.live && <span className="zpp-note">Select an eligible plan in Settings → Billing after account access.</span>}
        </article>)}
      </section>
      <p className="zpp-note">Proposed rates are not an invoice or binding offer. Your applicable license agreement and checkout terms govern fees, package entitlements and billing. Confirm revision, overage, cancellation and additional-service terms before purchase.</p>
      <div className="zpp-enterprise">
        <div><strong>More than 25 new packages per month?</strong><p>Contact ZapDocs about higher-volume requirements and pricing.</p></div>
        <a className="zpp-button" href="/demo">Contact sales</a>
      </div>
      <div className="zpp-enterprise">
        <div><strong>Already registered?</strong><p>View account access and available subscription options in Settings → Billing.</p></div>
        <button type="button" className="zpp-button" onClick={signIn}>Sign in</button>
      </div>
      <section className="zpp-section" aria-labelledby="zpp-compare-title">
        <h2 id="zpp-compare-title">Estimate your document costs.</h2>
        <div className="zpp-calculator">
          <div><p>Compare estimated monthly costs at your expected number of new packages. Enter an optional quoted per-package price from your current provider.</p>
            <label htmlFor="zpp-volume">New packages per month: {volume}</label>
            <input id="zpp-volume" type="range" min="1" max="25" step="1" value={volume} onChange={e => setVolume(Number(e.target.value))}/>
            <label htmlFor="zpp-plan">ZapDocs plan</label>
            <select id="zpp-plan" value={selectedPlan} onChange={e => setSelectedPlan(e.target.value)}>
              {plans.map(plan => <option key={plan.id} value={plan.id}>{plan.name} · {currency(plan.rate)}/{plan.unit}{plan.live ? "" : " (proposed)"}</option>)}
            </select>
            <label htmlFor="zpp-benchmark">Current provider quote ($/package, optional)</label>
            <input id="zpp-benchmark" type="number" min="0" max="100000" step="0.01" placeholder="Enter a quoted price" value={benchmark} onChange={e => { const v = e.target.value; if (v === "" || (Number(v) >= 0 && Number(v) <= 100000)) setBenchmark(v); }}/>
          </div>
          <div className="zpp-results" aria-live="polite">
            <p>{selected.name} · {selected.live ? "Configured rate estimate" : "Proposed rate estimate"}</p>
            <strong className="zpp-result-price">{cost === null ? "Not estimated" : currency(cost)}</strong>
            {cost === null ? <p>{selected.limit === null ? "Confirm the current package allowance." : "This volume exceeds the selected allowance. Choose a different plan or contact ZapDocs."}</p> : <p>Estimated monthly cost for {volume} new {volume === 1 ? "package" : "packages"}.</p>}
            {costs.map(plan => <div className="zpp-result-row" key={plan.id}><span>{plan.name}{plan.live ? "" : " (proposed)"}</span><strong>{plan.total === null ? "Not estimated" : currency(plan.total)}</strong></div>)}
            {quoted !== null && <div className="zpp-result-row"><span>Your quoted monthly cost</span><strong>{currency(quoted)}</strong></div>}
            {difference !== null && <div className="zpp-result-row"><span>{difference >= 0 ? "Illustrative monthly savings" : "Illustrative additional monthly cost"}</span><strong className={`zpp-difference${difference < 0 ? " higher" : ""}`}>{currency(Math.abs(difference))}</strong></div>}
          </div>
        </div>
        <p className="zpp-note">Estimates assume one new package per transaction, a constant chosen rate and no taxes or additional fees. They do not establish equivalent documents or legal services, savings guarantees, overage rates or purchase eligibility. When an allowance is unknown or exceeded, no subscription cost is estimated.</p>
      </section>
      <section className="zpp-section zpp-faq" aria-labelledby="zpp-faq-title">
        <h2 id="zpp-faq-title">Pricing questions, answered.</h2>
        {FAQ.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}
        <p className="zpp-note">More questions? <a href="/help-center">Visit the Help Center</a> or <a href="/supported-states">review state coverage</a>.</p>
      </section>
      <section className="zpp-final"><div><strong>See how ZapDocs fits your work.</strong><p>Request a complimentary walkthrough or discuss beta eligibility.</p></div><a className="zpp-button primary" href="/demo">Book a demo</a></section>
    </main>
    <footer className="zpp-footer"><div className="zpp-wrap"><span>© {new Date().getFullYear()} ZapDocs · Loan document automation</span><nav aria-label="Legal and support"><a href="/help-center">Help center</a><a href="/terms">Terms</a><a href="/privacy">Privacy</a><a href="/accessibility">Accessibility</a></nav></div></footer>
  </div>;
}
