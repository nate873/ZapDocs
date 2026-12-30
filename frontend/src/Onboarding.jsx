import { useEffect, useRef, useState } from "react";
import { ZapDocsLogo } from "./Header.jsx";
import BillingSettings from "./settings/BillingSettings.jsx";

const ROLES = [
  "Private lender", "Mortgage broker", "Loan originator", "Servicing professional", "Other",
];
const MARKETS = [
  "Florida", "California", "Tennessee", "Multiple states", "Other",
];
const VOLUMES = [
  "1–5", "6–10", "11–25", "26+", "Not sure",
];
const LIMITS = {
  full_name: 160, company: 200, job_title: 120, phone: 50,
  company_website: 250, company_address: 240, company_city: 100, company_state: 100,
  company_zip: 20, role: 80, lending_state: 80, monthly_loan_volume: 50,
};
const trim = (value, max = 200) => typeof value === "string" ? value.trim().slice(0, max) : "";
const selected = (value, options) => options.includes(value) ? value : "";

export function companyValues(user) {
  const meta = user?.user_metadata || {};
  const fullName = trim(meta.full_name || meta.name ||
    [meta.first_name, meta.last_name].filter(Boolean).join(" "), LIMITS.full_name);
  return {
    full_name: fullName,
    company: trim(meta.company, LIMITS.company),
    role: selected(meta.role, ROLES),
    job_title: trim(meta.job_title, LIMITS.job_title),
    phone: trim(meta.phone, LIMITS.phone),
    company_website: trim(meta.company_website, LIMITS.company_website),
    company_address: trim(meta.company_address, LIMITS.company_address),
    company_city: trim(meta.company_city, LIMITS.company_city),
    company_state: trim(meta.company_state, LIMITS.company_state),
    company_zip: trim(meta.company_zip, LIMITS.company_zip),
    lending_state: selected(meta.lending_state === "Both" ? "Multiple states" : meta.lending_state, MARKETS),
    monthly_loan_volume: selected(meta.monthly_loan_volume, VOLUMES),
  };
}

export function companyPayload(values, requireBasics = false) {
  const result = Object.fromEntries(Object.entries(LIMITS).map(([key, max]) => [key, trim(values[key], max)]));
  result.role = selected(result.role, ROLES);
  result.lending_state = selected(result.lending_state, MARKETS);
  result.monthly_loan_volume = selected(result.monthly_loan_volume, VOLUMES);
  if (requireBasics && (!result.full_name || !result.company || !result.role || !result.lending_state)) {
    throw new Error("Please complete your name, company, role and lending market.");
  }
  if (result.company_website) {
    let address;
    try {
      const input = result.company_website;
      address = new URL(/^[a-z][a-z0-9+.-]*:/i.test(input) ? input : "https://" + input);
    } catch {
      throw new Error("Enter a valid company website, or leave it blank.");
    }
    if (!["http:", "https:"].includes(address.protocol) || !address.hostname || address.username || address.password) {
      throw new Error("Enter a valid company website beginning with https://.");
    }
    result.company_website = address.href;
  }
  return result;
}

export function CompanyFields({ values, onChange, className = "zo-fields", requireBasics = false, disabled = false }) {
  const set = (key, value) => onChange(previous => ({ ...previous, [key]: value }));
  const input = (key, label, attrs = {}) => (
    <label key={key}>{label}
      <input value={values[key] || ""} maxLength={LIMITS[key]} disabled={disabled}
        onChange={e => set(key, e.target.value)} {...attrs}/>
    </label>
  );
  const select = (key, label, options, required = false) => (
    <label key={key}>{label}
      <select value={values[key] || ""} disabled={disabled} required={required} onChange={e => set(key, e.target.value)}>
        <option value="">Select an option</option>
        {options.map(option => <option value={option} key={option}>{option}</option>)}
      </select>
    </label>
  );
  const required = requireBasics ? " *" : "";
  return (
    <div className={className}>
      {input("full_name", "Full name" + required, { required: requireBasics, autoComplete: "name" })}
      {input("company", "Company / business name" + required, { required: requireBasics, autoComplete: "organization", placeholder: "Or your name if you lend individually" })}
      {select("role", "Your role" + required, ROLES, requireBasics)}
      {input("job_title", "Job title", {autoComplete: "organization-title"})}
      {input("phone", "Business phone", {type:"tel", autoComplete: "tel"})}
      {input("company_website", "Company website", {inputMode:"url", autoComplete:"url", placeholder:"example.com"})}
      {input("company_address", "Business street address", {autoComplete:"street-address"})}
      {input("company_city", "Business city", {autoComplete:"address-level2"})}
      {input("company_state", "Business state", {autoComplete:"address-level1"})}
      {input("company_zip", "Business ZIP / postal code", {autoComplete:"postal-code"})}
      {select("lending_state", "Primary lending market" + required, MARKETS, requireBasics)}
      {select("monthly_loan_volume", "Estimated loans per month", VOLUMES)}
    </div>
  );
}

export function companyOnboardingComplete(user) {
  return Boolean(user?.user_metadata?.zapdocs_onboarding_company_completed_at);
}

export function onboardingComplete(user) {
  return Boolean(user?.user_metadata?.zapdocs_onboarding_completed_at);
}

export default function Onboarding({
  user, supabase, apiJson, access, onAccessChange, onComplete, onHome, onSignOut,
}) {
  const [companySaved, setCompanySaved] = useState(() => companyOnboardingComplete(user));
  const [step, setStep] = useState(() => companyOnboardingComplete(user) ? "plan" : "company");
  const [form, setForm] = useState(() => companyValues(user));
  const [consent, setConsent] = useState(Boolean(user?.user_metadata?.terms_acknowledged_at));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const actionLock = useRef(false);
  const active = useRef(false);
  const cache = useRef({data:null,pending:null});
  const betaApproved = access?.allowed === true && (access.access_type === "beta" || access.access_type === "legacy_beta");

  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);
  useEffect(() => { window.scrollTo(0,0); }, [step]);

  async function saveCompany(event) {
    event.preventDefault();
    if (actionLock.current) return;
    actionLock.current = true;
    setBusy(true); setError("");
    try {
      const data = companyPayload(form, true);
      if (!consent) throw new Error("Please agree to the Terms of Use and acknowledge the Privacy Policy.");
      // These are account profile fields only. No plan, credit, entitlement or
      // user-controlled approval information is stored or trusted here.
      const { error: saveError } = await supabase.auth.updateUser({data:{
        ...data,
        zapdocs_onboarding_requested: true,
        zapdocs_onboarding_company_completed_at: new Date().toISOString(),
        ...(!user?.user_metadata?.terms_acknowledged_at ? {
          terms_acknowledged_at: new Date().toISOString(), terms_source: "/terms",
        } : {}),
      }});
      if (saveError) throw saveError;
      if (!active.current) return;
      setCompanySaved(true);
      // Re-check in case an invitation was approved or revoked during setup.
      const latest = await apiJson("/api/billing/access");
      if (typeof latest?.allowed !== "boolean") throw new Error("Workspace access could not be verified.");
      if (!active.current) return;
      onAccessChange(latest);
      setStep("plan");
    } catch (err) {
      if (active.current) setError(err.message || "Unable to save your company profile.");
    } finally {
      actionLock.current = false;
      if (active.current) setBusy(false);
    }
  }

  async function finish() {
    if (!companySaved || actionLock.current) return;
    actionLock.current = true;
    setBusy(true); setError("");
    try {
      // Never use an onboarding flag, a selected card, or a checkout redirect as
      // proof of payment. The authenticated backend verifies current access.
      const latest = await apiJson("/api/billing/access");
      if (typeof latest?.allowed !== "boolean") throw new Error("Workspace access could not be verified.");
      if (!active.current) return;
      onAccessChange(latest);
      if (!latest.allowed) throw new Error("Your access is not active yet. Choose a plan or refresh billing after payment.");
      const { error: completeError } = await supabase.auth.updateUser({data:{
        zapdocs_onboarding_completed_at: new Date().toISOString(),
      }});
      if (completeError) throw completeError;
      if (active.current) {
        const url = new URL(window.location.href);
        // An unconfirmed package return stays available for the existing billing
        // confirmation flow. Never discard it based only on a URL or profile.
        if (!url.searchParams.has("package_session_id")) {
          url.searchParams.delete("settings");
          url.searchParams.delete("checkout");
          window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
        }
        onComplete();
      }
    } catch (err) {
      if (active.current) setError(err.message || "Unable to finish onboarding.");
    } finally {
      actionLock.current = false;
      if (active.current) setBusy(false);
    }
  }

  return (
    <div className="zo-page">
      <style>{`
        .zo-page{min-height:100vh;background:#f5f7fb;color:#17213d;font-family:Inter,system-ui,sans-serif}
        .zo-page *{box-sizing:border-box}.zo-header{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;background:#fff;border-bottom:1px solid #e3e8f1;padding:15px clamp(16px,4vw,44px)}
        .zo-header-links{display:flex;align-items:center;gap:14px;flex-wrap:wrap}.zo-page a{color:#3930eb;text-decoration:none;font-weight:650}.zo-page a:hover{text-decoration:underline}
        .zo-page button{font:inherit;cursor:pointer}.zo-page button:disabled{opacity:.55;cursor:not-allowed}
        .zo-link-button{padding:9px 14px;border:1px solid #d7deeb;background:#fff;border-radius:9px;color:#45516a;font-size:13px}
        .zo-main{max-width:1000px;margin:0 auto;padding:34px clamp(15px,3vw,28px) 55px}
        .zo-intro{margin-bottom:24px}.zo-intro h1{margin:0 0 8px;font-size:clamp(26px,4vw,37px);letter-spacing:-.045em;line-height:1.15}.zo-intro p{font-size:14px;line-height:1.6;color:#63718a;margin:0}
        .zo-steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin:0 0 23px;list-style:none;padding:0}
        .zo-steps li{display:flex;align-items:center;gap:9px;padding:12px 13px;border-radius:10px;background:#e9edf4;color:#6d7990;font-size:12px;font-weight:700;min-width:0}
        .zo-steps li.current{background:#eae9ff;color:#3930eb;border:1px solid #c6c5ff}.zo-steps li.done{background:#e5f4ed;color:#177249}
        .zo-step-num{flex:0 0 25px;height:25px;border-radius:50%;display:grid;place-items:center;background:#fff;font-weight:800}
        .zo-card{background:#fff;border:1px solid #e0e6f1;border-radius:17px;padding:clamp(19px,4vw,32px);box-shadow:0 12px 42px #24325c08;min-width:0}
        .zo-card>h2{font-size:24px;margin:0 0 7px;letter-spacing:-.035em}.zo-card>p,.zo-help{font-size:13px;line-height:1.6;color:#65728a;margin:0}
        .zo-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;margin:25px 0}
        .zo-fields label{display:grid;gap:7px;font-size:13px;font-weight:650;align-content:start;min-width:0}
        .zo-fields input,.zo-fields select{width:100%;min-width:0;min-height:44px;border:1px solid #d5dce9;border-radius:8px;background:#fff;color:#18233f;padding:10px 12px;font:inherit;font-size:14px}
        .zo-fields input:disabled,.zo-fields select:disabled{background:#f4f6fa}
        .zo-required{font-size:12px;color:#64718a;margin:14px 0 0}
        .zo-consent{display:flex;align-items:flex-start;gap:10px;font-size:13px;line-height:1.5;color:#526078;margin:18px 0}.zo-consent input{margin:3px 0 0}
        .zo-actions{display:flex;align-items:center;gap:13px;flex-wrap:wrap;justify-content:space-between;padding-top:19px;margin-top:19px;border-top:1px solid #e8ecf3}
        .zo-button{padding:12px 20px;border-radius:9px;border:1px solid #d4dceb;background:#fff;color:#3a4762;font-weight:700}.zo-button.primary{background:#3930eb;border-color:#3930eb;color:white}.zo-button.primary:hover:not(:disabled){background:#2c22d1}
        .zo-error{padding:13px 15px;background:#fff0f1;border:1px solid #ffd1d6;color:#aa2440;border-radius:9px;margin:12px 0;font-size:13px;line-height:1.5}
        .zo-work-email{overflow-wrap:anywhere}.zo-tip{margin:19px 0 0;font-size:13px;color:#63718a;line-height:1.6}
        .zo-page button:focus-visible,.zo-page input:focus-visible,.zo-page select:focus-visible,.zo-page a:focus-visible{outline:3px solid #9ea2ff;outline-offset:3px}
        @media(max-width:620px){.zo-fields{grid-template-columns:1fr}.zo-steps li{padding:9px 7px;gap:5px;font-size:11px}.zo-step-num{flex-basis:20px;height:20px}.zo-main{padding-top:23px}.zo-actions,.zo-header-links{gap:9px}}
      `}</style>
      <header className="zo-header">
        <ZapDocsLogo width={156} height={44}/>
        <div className="zo-header-links">
          <a href="/demo" target="_blank" rel="noopener noreferrer">Schedule a demo</a>
          <button type="button" className="zo-link-button" onClick={onHome}>Website</button>
          <button type="button" className="zo-link-button" onClick={onSignOut}>Sign out</button>
        </div>
      </header>
      <main className="zo-main">
        <section className="zo-intro">
          <h1>Set up your ZapDocs workspace</h1>
          <p className="zo-work-email">Signed in as {user.email || "your account"}</p>
        </section>
        <ol className="zo-steps" aria-label="Account setup progress">
          <li className="done"><span className="zo-step-num" aria-hidden="true">✓</span>Account created</li>
          <li className={step === "company" ? "current" : "done"} aria-current={step === "company" ? "step" : undefined}>
            <span className="zo-step-num" aria-hidden="true">{step === "plan" ? "✓" : "2"}</span>Company profile
          </li>
          <li className={step === "plan" ? "current" : ""} aria-current={step === "plan" ? "step" : undefined}>
            <span className="zo-step-num" aria-hidden="true">3</span>{betaApproved ? "Beta access" : "Choose a plan"}
          </li>
        </ol>
        {step === "company" ? (
          <section className="zo-card">
            <h2>Tell us about your company</h2>
            <p>Set up your account's business profile. You can update these details in My profile later.</p>
            <div className="zo-required">* Required fields</div>
            <form onSubmit={saveCompany}>
              <CompanyFields values={form} onChange={setForm} requireBasics disabled={busy}/>
              {!user?.user_metadata?.terms_acknowledged_at && <label className="zo-consent">
                <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} required disabled={busy}/>
                <span>I agree to the <a href="/terms" target="_blank" rel="noopener noreferrer">Terms of Use</a> and acknowledge the <a href="/privacy" target="_blank" rel="noopener noreferrer">Privacy Policy</a>.</span>
              </label>}
              {error && <div className="zo-error" role="alert">{error}</div>}
              <div className="zo-actions">
                <span className="zo-help">No borrower or loan details are required.</span>
                <button type="submit" className="zo-button primary" disabled={busy}>{busy ? "Saving…" : betaApproved ? "Save & continue" : "Save & choose a plan"}</button>
              </div>
            </form>
          </section>
        ) : (
          <section className="zo-card">
            {betaApproved ? <>
              <h2>Welcome to the ZapDocs Beta</h2>
              <p>Your complimentary membership is active. No credit card or subscription selection is required.</p>
              <div style={{marginTop:20,padding:20,border:"1px solid #cdebdc",borderRadius:12,background:"#eaf8f0",color:"#176b50"}}>
                <strong style={{display:"block",fontSize:23}}>Beta · $0 / month</strong>
                <p style={{margin:"8px 0 0",fontSize:13,color:"#176b50"}}>{access.beta_expires_at ? "Access ends "+new Date(access.beta_expires_at).toLocaleString()+"." : "No fixed expiration."} You can upgrade later in Settings → Billing.</p>
              </div>
            </> : <>
              <h2>Choose how you want to use ZapDocs</h2>
              <p>Purchase a one-time package or choose a monthly plan. Invited Beta users can refresh billing to verify their approved email.</p>
              <div style={{marginTop:24}}>
                <BillingSettings apiJson={apiJson} onAccessChange={onAccessChange} billingCache={cache.current} onboarding/>
              </div>
            </>}
            {error && <div className="zo-error" role="alert">{error}</div>}
            <div className="zo-actions">
              <button type="button" className="zo-button" disabled={busy} onClick={()=>{setStep("company");setError("");}}>Back to company profile</button>
              {access?.allowed ? (
                <button type="button" className="zo-button primary" disabled={busy} onClick={finish}>
                  {busy ? "Verifying access…" : "Open my workspace"}
                </button>
              ) : <p className="zo-help">Your workspace opens after your payment or approved invitation is verified.</p>}
            </div>
          </section>
        )}
        <p className="zo-tip">Prefer help getting started? <a href="/demo" target="_blank" rel="noopener noreferrer">Schedule a demo</a>. You can sign out and complete your setup later.</p>
      </main>
    </div>
  );
}
