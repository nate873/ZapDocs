import { useCallback, useEffect, useRef, useState } from "react";

const money = (n, currency = "usd") => {
  try { return new Intl.NumberFormat("en-US", {style:"currency", currency:currency.toUpperCase()}).format(n / 100); }
  catch { return String(n / 100); }
};
const date = value => {
  const d = typeof value === "number" ? new Date(value * 1000) : new Date(value);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString();
};
const STATE_LABELS = {active:"Active",past_due:"Payment past due",unpaid:"Unpaid",incomplete:"Payment incomplete",trialing:"Trialing",paused:"Paused"};

// Cache is owned by the authenticated workspace; it is never stored in
// localStorage and does not grant access or authorize checkout.
function requestBillingSnapshot(cache, apiJson, packageSession) {
  if (cache.pending?.packageSession === packageSession) return cache.pending.promise;
  const promise = (async () => {
    let packageNotice = "";
    let packageVerified = false;
    if (packageSession) {
      try {
        await apiJson("/api/billing/confirm-package", {method:"POST", body:JSON.stringify({session_id:packageSession})});
        packageVerified = true;
        packageNotice = "Your one-time package payment was verified.";
      } catch {
        packageNotice = "Your package payment has not been verified yet. Refresh in a moment or contact support.";
      }
    }
    const next = await apiJson("/api/billing/status");
    if (!next?.access || typeof next.access.allowed !== "boolean") {
      throw new Error("Billing access could not be verified. Make sure the updated backend is running.");
    }
    return { next, packageNotice, packageVerified };
  })();
  cache.pending = { packageSession, promise };
  const release = () => { if (cache.pending?.promise === promise) cache.pending = null; };
  promise.then(release, release);
  return promise;
}

// The authenticated billing API is the source of truth for subscription
// allowances. Never count local loan records or invent a quota for Beta.
function monthlyLoanUsage(access) {
  const limit = access?.monthly_limit;
  const used = access?.monthly_used;
  const remaining = access?.monthly_remaining;
  if (!Number.isSafeInteger(limit) || limit <= 0 ||
      !Number.isSafeInteger(used) || used < 0 ||
      !Number.isSafeInteger(remaining) || remaining < 0 ||
      remaining !== Math.max(0, limit - used)) return null;
  return { limit, used, remaining };
}

function LoanUsage({ access, paid, isBeta, packageOnly, loading, verified }) {
  const usage = paid ? monthlyLoanUsage(access) : null;
  const periodEnd = access?.period_end ? date(access.period_end) : "";
  const available = access?.packages_available;
  const packageCount = Number.isSafeInteger(available) && available >= 0 ? available : null;

  if (!paid && !isBeta && !packageOnly) return null;

  return <section className="zbill-usage" aria-label="Loan usage">
    <div className="zbill-usage-heading">
      <h3>{packageOnly ? "Loan package balance" : "Monthly loan usage"}</h3>
      {loading ? <span className="zbill-usage-status">Updating…</span>
        : !verified ? <span className="zbill-usage-status">Last loaded balance</span> : null}
    </div>
    {paid ? usage ? <>
      <div className="zbill-usage-numbers">
        <div>
          <div className="zbill-usage-count">{usage.remaining}<small> / {usage.limit}</small></div>
          <p>{usage.remaining === 1 ? "Loan package remaining" : "Loan packages remaining"}</p>
        </div>
        <div className="zbill-usage-detail"><strong>{usage.used} used</strong><p>of {usage.limit} included</p></div>
      </div>
      <progress className={`zbill-usage-progress${usage.remaining === 0 ? " exhausted" : ""}`}
        max={usage.limit} value={Math.min(usage.used, usage.limit)}
        aria-label="Monthly loan packages used" aria-valuetext={`${usage.used} of ${usage.limit} loan packages used`} />
      <p className="zbill-usage-footer">{usage.remaining === 0 ? "Your included monthly loan packages have been used. " : ""}{periodEnd ? `Current billing period ends ${periodEnd}. Your allowance resets when a new billing period begins.` : "Your allowance follows your Stripe billing period."}</p>
    </> : <p className="zbill-usage-footer">Monthly usage is unavailable. Refresh billing to check your remaining allowance.</p>
    : isBeta ? <>
      <div className="zbill-usage-count zbill-usage-unlimited">No monthly quota</div>
      <p>Your Beta plan has no monthly subscription allowance configured.</p>
    </> : <>
      <div className="zbill-usage-count">{packageCount === null ? "Unavailable" : packageCount}</div>
      <p>{packageCount === null ? "Refresh billing to check your balance." : "Unassigned loan packages remaining. One-time purchases do not have a monthly reset."}</p>
    </>}
  </section>;
}

export default function BillingSettings({ apiJson, onAccessChange, billingCache, onboarding = false }) {
  const localCache = useRef({ data: null, pending: null });
  const cache = billingCache || localCache.current;
  const [data, setData] = useState(() => cache.data);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [verified, setVerified] = useState(false);
  const [busy, setBusy] = useState(false);
  const [packageNotice, setPackageNotice] = useState("");
  const [checkoutResult] = useState(() => new URLSearchParams(window.location.search).get("checkout"));
  const mounted = useRef(false);
  const refreshRequest = useRef(0);
  const checkoutLock = useRef(false);
  const accessCallback = useRef(onAccessChange);
  useEffect(() => { accessCallback.current = onAccessChange; }, [onAccessChange]);

  const refresh = useCallback(async () => {
    const request = ++refreshRequest.current;
    const isCurrent = () => mounted.current && request === refreshRequest.current;
    setLoading(true); setVerified(false); setError("");
    try {
      const packageSession = new URLSearchParams(window.location.search).get("package_session_id");
      const result = await requestBillingSnapshot(cache, apiJson, packageSession);
      if (!isCurrent()) return;
      const { next, packageNotice: notice, packageVerified } = result;
      if (notice) setPackageNotice(notice);
      if (packageSession && packageVerified) {
        const url = new URL(window.location.href);
        if (url.searchParams.get("package_session_id") === packageSession) {
          url.searchParams.delete("package_session_id");
          window.history.replaceState(window.history.state, "", url.pathname+url.search+url.hash);
        }
      }
      cache.data = next;
      setData(next);
      setVerified(true);
      accessCallback.current?.(next.access);
    } catch (e) {
      if (isCurrent()) setError(e.message || "Unable to check billing status.");
    } finally {
      if (isCurrent()) setLoading(false);
    }
  }, [apiJson, cache]);

  useEffect(() => {
    mounted.current = true;
    refresh();
    return () => {
      mounted.current = false;
      ++refreshRequest.current;
    };
  }, [refresh]);

  async function open(path, body = {}) {
    if (!verified || loading || checkoutLock.current) return;
    checkoutLock.current = true;
    setBusy(true); setError("");
    let navigating = false;
    try {
      const next = await apiJson(path, {method:"POST", body:JSON.stringify(body)});
      const target = new URL(next?.url || "");
      if (target.protocol !== "https:" || target.username || target.password || !["checkout.stripe.com", "billing.stripe.com"].includes(target.hostname)) {
        throw new Error("Invalid Stripe session URL.");
      }
      if (mounted.current) {
        window.location.assign(target.href);
        navigating = true;
      }
    } catch(e) {
      if (mounted.current) setError(e.message || "Could not open Stripe.");
    } finally {
      if (!navigating) {
        checkoutLock.current = false;
        if (mounted.current) setBusy(false);
      }
    }
  }

  const access = data?.access;
  const isBeta = access?.access_type === "beta" || access?.access_type === "legacy_beta";
  const legacy = access?.access_type === "legacy_beta";
  const paid = access?.access_type === "paid";
  const packageOnly = access?.access_type === "package";
  const testMode = data?.mode === "test";
  const subscriptions = data?.subscriptions || [];
  const plans = (data?.plans || []).filter(p=>!isBeta || p.billing_type!=="payment");
  const invoices = data?.invoices || [];
  const hasExistingSub = subscriptions.length > 0;
  const betaAvailable = access?.beta_grant_active === true;
  const paidStatusUnknown = access?.paid_status_unavailable === true;
  const betaOffer = data?.beta_plan;
  const subscriptionAction = p => p.billing_type === "payment" ? "Buy one package" : isBeta ? `Upgrade to ${p.label}` : `Choose ${p.label}`;
  const unavailable = !data && !loading;

  return <section className="zbill">
    <style>{`
      .zbill{color:#18233d;font-family:inherit;min-width:0;min-height:280px}
      .zbill *{box-sizing:border-box}
      .zbill h2,.zbill h3,.zbill h4,.zbill p{margin:0}
      .zbill h2{font-size:25px;letter-spacing:-.035em;line-height:1.2}
      .zbill h3{font-size:18px;letter-spacing:-.02em}
      .zbill h4{font-size:15px}.zbill p{font-size:13px;color:#64718b;line-height:1.55}
      .zbill-heading{display:flex;justify-content:space-between;gap:16px;align-items:flex-start;margin-bottom:18px}
      .zbill-heading p{margin-top:7px}
      .zbill-note,.zbill-error{border-radius:10px;padding:13px 15px;margin:12px 0;font-size:13px;line-height:1.5}
      .zbill-note{background:#f1f5ff;border:1px solid #dde5ff;color:#384c84}
      .zbill-note strong{display:block;margin-bottom:4px}
      .zbill-note p{color:inherit}
      .zbill-error{background:#fff1f2;border:1px solid #fecdd3;color:#a51d35}
      .zbill-current{border:1px solid #e1e7f0;border-radius:14px;padding:22px;background:linear-gradient(130deg,#fff,#f4f6ff);margin:15px 0 22px;display:flex;align-items:center;justify-content:space-between;gap:18px;flex-wrap:wrap}
      .zbill-current small{font-size:11px;color:#64718b;font-weight:700;text-transform:uppercase;letter-spacing:.06em}
      .zbill-current h3{margin:7px 0}
      .zbill-usage{border:1px solid #dfe5ef;border-radius:14px;background:#fff;padding:22px;margin:0 0 24px}
      .zbill-usage-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:17px}
      .zbill-usage-status{font-size:12px;color:#64718b}
      .zbill-usage-numbers{display:flex;align-items:flex-end;justify-content:space-between;gap:14px;flex-wrap:wrap}
      .zbill-usage-count{font-weight:800;font-size:34px;color:#182449;letter-spacing:-.04em;line-height:1.15;margin-bottom:4px;font-variant-numeric:tabular-nums}
      .zbill-usage-count small{font-size:19px;font-weight:650;color:#64718b;letter-spacing:-.01em}
      .zbill-usage-unlimited{font-size:24px}
      .zbill-usage-detail{text-align:right;color:#34415d;font-size:13px}
      .zbill-usage-progress{display:block;appearance:none;-webkit-appearance:none;width:100%;height:10px;border:0;border-radius:99px;background:#e9edf7;overflow:hidden;accent-color:#3930eb;margin:15px 0 10px}
      .zbill-usage-progress::-webkit-progress-bar{background:#e9edf7;border-radius:99px}
      .zbill-usage-progress::-webkit-progress-value{background:#3930eb;border-radius:99px}
      .zbill-usage-progress::-moz-progress-bar{background:#3930eb;border-radius:99px}
      .zbill-usage-progress.exhausted{accent-color:#b76b13}
      .zbill-usage-progress.exhausted::-webkit-progress-value{background:#b76b13}
      .zbill-usage-progress.exhausted::-moz-progress-bar{background:#b76b13}
      .zbill-usage-footer{margin-top:6px!important}
      @media(max-width:600px){.zbill-usage{padding:17px}.zbill-usage-detail{text-align:left}}
      .zbill-badge{display:inline-flex;background:#e5ebff;color:#3044b8;border-radius:99px;padding:5px 10px;font-size:11px;font-weight:750;white-space:nowrap}
      .zbill-badge.good{background:#dff8ed;color:#197150}.zbill-badge.warn{background:#fff1db;color:#935d16}
      .zbill-price{font-size:30px;letter-spacing:-.04em;font-weight:800;line-height:1.1;display:block;color:#182449;margin-top:16px}.zbill-price small{font-size:12px;font-weight:600;letter-spacing:0;color:#68748b}
      .zbill-plans{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,225px),1fr));gap:13px;margin:14px 0 24px}
      .zbill-plan{display:flex;flex-direction:column;align-items:flex-start;min-width:0;border:1px solid #dfe5ef;background:white;border-radius:13px;padding:20px}
      .zbill-plan:first-child{border-color:#a4b0ff;box-shadow:0 5px 20px #4338ed0b}
      .zbill-plan p{margin:13px 0 20px}
      .zbill-button{border:1px solid #d3daea;border-radius:9px;background:white;color:#34415d;padding:10px 15px;font:inherit;font-size:13px;font-weight:700;cursor:pointer}
      .zbill-button.primary{background:#3930eb;border-color:#3930eb;color:white}.zbill-button.primary:hover:not(:disabled){background:#2820cf}
      .zbill-button:disabled{opacity:.5;cursor:not-allowed}.zbill-plan .zbill-button{width:100%;margin-top:auto}
      .zbill-lines{border:1px solid #e0e6ef;border-radius:11px;margin:13px 0 20px;overflow:hidden}.zbill-line{display:flex;align-items:center;justify-content:space-between;gap:9px;flex-wrap:wrap;padding:12px 14px;border-bottom:1px solid #edf0f6;font-size:13px}
      .zbill-line:last-child{border-bottom:0}.zbill-line small{display:block;color:#67758b;margin-top:4px}.zbill-line a{font-size:12px;color:#4035dd;font-weight:700}
      .zbill-plan h4,.zbill-current h3,.zbill-price{overflow-wrap:anywhere}.zbill-loading{min-height:160px;border:1px solid #e0e6ef;border-radius:12px;padding:22px;background:#f8f9fd}.zbill-foot{margin-top:19px;color:#66748b;font-size:11.5px}
      .zbill button:focus-visible,.zbill a:focus-visible{outline:3px solid #a5a8ff;outline-offset:3px}
      @media(max-width:600px){.zbill-plans{grid-template-columns:1fr}.zbill-heading{flex-wrap:wrap}.zbill-current{padding:17px}.zbill-price{font-size:26px}}
    `}</style>
    <div className="zbill-heading">
      <div><h2>{onboarding ? "Available plans" : "Billing & subscription"}</h2><p>{onboarding ? "Secure checkout is handled by Stripe." : "Choose a plan or manage your current ZapDocs access."}</p></div>
      <button type="button" className="zbill-button" onClick={refresh} disabled={loading || busy}>{loading ? "Checking…" : "Refresh"}</button>
    </div>
    {checkoutResult === "success" && <div className="zbill-note" role="status"><strong>Returned from checkout</strong><p>We verify your payment or subscription directly with Stripe. If payment is still processing, refresh in a few seconds.</p></div>}
    {checkoutResult === "cancelled" && <div className="zbill-note"><p>Checkout was cancelled. You can choose a plan when ready.</p></div>}
    {packageNotice && <div className="zbill-note" role="status">{packageNotice}</div>}
    {error && <div className="zbill-error" role="alert">{error}</div>}
    {!data && loading && <div className="zbill-loading" role="status"><p>Checking your access and billing options…</p></div>}
    {data && loading && <p role="status">Refreshing billing details…</p>}
    {data && !loading && !verified && <p role="status">Previously loaded information is shown. Refresh to verify current access and enable billing actions.</p>}
    {unavailable && <p>Billing could not be loaded. Retry or contact support. Payments are never inferred from a checkout redirect.</p>}
    {data && <>
      {testMode && <div className="zbill-note"><strong>Stripe test environment</strong><p>No real payments are collected. Use test cards and fictional loan data only.</p></div>}
      {isBeta && <div className="zbill-note">
        <strong>{legacy ? "Open beta setup mode" : "Beta subscription"}</strong>
        <p>{legacy ? "Paid checkout is disabled for all accounts until billing is switched to test or live." : "Your account is on the invite-only Beta plan. No card or recurring charge is required. You can upgrade whenever paid checkout is available."}{!legacy && (access.beta_expires_at ? ` Access ends ${date(access.beta_expires_at)}.` : " No fixed expiration; ZapDocs can end Beta access.")}</p>
        {hasExistingSub && <p style={{marginTop:7}}>Beta access does not cancel your existing Stripe subscription. Use the billing portal to review or cancel recurring charges.</p>}
        {paidStatusUnknown && <p style={{marginTop:7}}>We could not verify paid billing right now. Beta access remains available; refresh before starting or managing a paid plan.</p>}
      </div>}
      {paid && betaAvailable && <div className="zbill-note"><strong>Beta invitation retained</strong><p>Your paid plan is now active. Complimentary access remains available if your paid subscription ends, while your Beta grant is active. This does not cancel your recurring charges.</p></div>}
      <div className="zbill-current">
        <div>
          <small>Current access</small>
          <h3>{legacy ? "Open beta setup" : isBeta ? "Beta" : paid || packageOnly ? access.plan : "Plan or package required"}</h3>
          {isBeta && <p>$0 / month{hasExistingSub ? " · Existing subscriptions are separate" : ""}</p>}
          {subscriptions.map((s,i)=><p key={i}>{s.plan} · {STATE_LABELS[s.status] || s.status}{s.cancel_at_period_end ? " · Cancels at period end" : ""}</p>)}
          {packageOnly && <p>{access.packages_available} unassigned packages · {access.packages_ready} ready downloads · {access.packages_downloaded} used downloads</p>}
          {paid && onboarding && monthlyLoanUsage(access) && <p>{access.monthly_remaining} of {access.monthly_limit} loan packages remaining</p>}
          {!isBeta && !paid && !packageOnly && <p>{data.mode === "beta" ? "Private Beta is invitation-only. Paid checkout is currently disabled." : "Choose a one-time package or recurring subscription."}</p>}
        </div>
        <span className={`zbill-badge ${access.allowed ? "good" : "warn"}`}>{access.allowed ? "Workspace unlocked" : "Workspace locked"}</span>
        {data.has_customer && <button type="button" className="zbill-button" disabled={busy || loading || !verified} onClick={()=>open("/api/billing/portal")}>Manage billing in Stripe</button>}
      </div>
      {!onboarding && <LoanUsage access={access} paid={paid} isBeta={isBeta} packageOnly={packageOnly} loading={loading} verified={verified} />}
      {!legacy && !hasExistingSub && !paidStatusUnknown && <>
        <h3>{isBeta ? "Upgrade your plan" : "Choose your plan"}</h3>
        {!isBeta && betaOffer && <div className="zbill-note"><strong>Beta · $0/month · Invitation only</strong><p>Already invited? Verify that you signed in with the exact invited email address, then refresh. Registration alone does not activate free access.</p></div>}
        {isBeta && <p style={{marginTop:8}}>Stay on Beta for free or voluntarily start a monthly paid plan. Opening or cancelling checkout does not remove your Beta access.</p>}
        {plans.length ? <div className="zbill-plans">{plans.map(p=><article className="zbill-plan" key={p.id}>
          <h4>{p.label}</h4>
          <span className="zbill-price">{money(p.amount)} <small>{p.billing_type==="payment"?"/ package":"/ month"}</small></span>
          <p>{p.billing_type==="payment"?"One standard package download for one loan record. No recurring payment.":`${p.monthly_limit} new loan packages per Stripe billing month. Confirm renewal terms in Checkout.`}</p>
          <button type="button" className="zbill-button primary" disabled={busy || loading || !verified || !data.checkout_enabled}
            onClick={()=>open("/api/billing/checkout",{plan:p.id})}>{busy ? "Opening Stripe…" : subscriptionAction(p)}</button>
        </article>)}</div> : <p style={{marginTop:10}}>{data.pricing_unavailable ? "Subscription prices are temporarily unavailable. Try refreshing." : "No subscription prices are configured yet."}</p>}
        {!data.checkout_enabled && <p style={{marginBottom:20}}>New paid checkout is currently unavailable. No payment is required to stay on an approved Beta plan.</p>}
      </>}
      {!onboarding && <>
      <h3>Billing history</h3>
      {invoices.length ? <div className="zbill-lines">{invoices.map(i=><div className="zbill-line" key={i.id}>
        <div><strong>{i.number || "Invoice"}</strong><small>{date(i.created)} · {i.status}</small></div>
        <strong>{money(i.total,i.currency)}</strong>
        {typeof i.url === "string" && /^https:\/\//i.test(i.url) && <a href={i.url} target="_blank" rel="noreferrer">View invoice</a>}
      </div>)}</div> : <p style={{marginTop:10}}>{data.invoices_unavailable ? "Billing history is temporarily unavailable. Refresh or check Stripe." : "No invoices yet."}</p>}
      </>}
    </>}
    <p className="zbill-foot">Payment details, invoices and cancellations are handled by Stripe. ZapDocs does not receive card information.</p>
  </section>;
}
