import { useEffect, useRef, useState } from "react";

const LABELS = {
  PROPERTY_ADDRESS: "Property address", PROPERTY_CITY: "City",
  PROPERTY_STATE: "Property state", PROPERTY_ZIP: "ZIP code",
  COUNTY: "County", APN: "Parcel number / APN", TITLE_NUMBER: "Title order number",
  VESTING: "Current record vesting", TITLE_COMPANY: "Title company",
  ESCROW_NUMBER: "Escrow number", RECORD_OWNERS: "Record owners",
  LEGAL_DESCRIPTION: "Legal description", EXISTING_LIENS: "Recorded liens",
  TITLE_EXCEPTIONS: "Title exceptions / requirements"
};
const IMPORTABLE = ["PROPERTY_ADDRESS", "PROPERTY_CITY", "PROPERTY_STATE", "PROPERTY_ZIP", "COUNTY", "APN", "TITLE_NUMBER"];
const STATES = { FL: "Florida", CA: "California", TN: "Tennessee" };
const MAX_BYTES = 10 * 1024 * 1024;

function Icon({ name, size = 20 }) {
  const paths = {
    upload: <><path d="M12 16V4m-5 5 5-5 5 5"/><path d="M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/></>,
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h6"/></>,
    spark: <><path d="M12 2l2.2 7.1L21 12l-6.8 2.9L12 22l-2.2-7.1L3 12l6.8-2.9L12 2Z"/><path d="M19 3v4m-2-2h4"/></>,
    arrow: <path d="M4 12h16m-6-6 6 6-6 6"/>,
    check: <path d="m5 12 4 4L19 6"/>,
    lock: <><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></>
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

export default function PrelimImport({ authFetch, onCreate }) {
  const fileInput = useRef(null);
  const reviewRef = useRef(null);
  const request = useRef(null);
  const running = useRef(false);
  const [file, setFile] = useState(null);
  const [consent, setConsent] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [selected, setSelected] = useState({});
  const [values, setValues] = useState({});
  const [loanState, setLoanState] = useState("");

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (result) reviewRef.current?.scrollIntoView({ behavior: "auto", block: "nearest" });
  }, [result]);

  function reset(nextFile = null) {
    if (running.current) return;
    setFile(null); setConsent(false); setResult(null); setSelected({});
    setValues({}); setLoanState(""); setError("");
    if (!nextFile) { if(fileInput.current) fileInput.current.value = ""; return; }
    if (!/\.pdf$/i.test(nextFile.name) && nextFile.type !== "application/pdf") {
      setError("Select a PDF preliminary title report."); return;
    }
    if (nextFile.size === 0 || nextFile.size > MAX_BYTES) {
      setError("Choose a non-empty PDF of 10 MB or less."); return;
    }
    setFile(nextFile);
  }

  async function extract() {
    if (!file || !consent || running.current) return;
    running.current = true;
    setBusy(true); setError(""); setResult(null); setSelected({}); setValues({}); setLoanState("");
    const controller = new AbortController();
    request.current = controller;
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("consent", "yes");
      const response = await authFetch("/api/prelim/extract", {
        method: "POST", body: form, signal: controller.signal
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.fields || typeof data.fields !== "object" || Array.isArray(data.fields)) {
        const fallback = response.status === 404 || (response.ok && !data?.fields)
          ? "The prelim extraction endpoint is not available. Confirm it is installed on your backend."
          : response.status === 503
          ? "Prelim extraction is not enabled on the server."
          : `Could not extract the report (HTTP ${response.status}).`;
        throw new Error(typeof data?.error === "string" ? data.error : fallback);
      }
      const rows = Object.fromEntries(Object.keys(LABELS)
        .filter(key => data.fields[key] && typeof data.fields[key] === "object")
        .map(key => [key, data.fields[key]]));
      setValues(Object.fromEntries(Object.entries(rows).map(([key,row]) =>
        [key, typeof row.value === "string" ? row.value : ""])));
      setResult({fields: rows, warnings: Array.isArray(data.warnings) ? data.warnings.filter(w => typeof w === "string") : []});
    } catch (err) {
      if (err.name !== "AbortError") setError(err.message || "Unable to extract this report.");
    } finally {
      if (request.current === controller) request.current = null;
      running.current = false;
      setBusy(false);
    }
  }

  const eligible = key => IMPORTABLE.includes(key) && result?.fields[key]?.can_apply === true;
  const chosen = IMPORTABLE.filter(key => eligible(key) && selected[key] && values[key]?.trim());
  const found = result ? Object.values(result.fields).filter(row => typeof row.value === "string" && row.value.trim()).length : 0;
  const reportedState = (values.PROPERTY_STATE || "").trim().toUpperCase();
  const stateMismatch = Boolean(loanState && reportedState && reportedState !== loanState);

  async function createDraft() {
    if (running.current || !chosen.length || !Object.hasOwn(STATES, loanState)) return;
    if (stateMismatch) {
      setError("The report's property state differs from the selected loan state. Check the original report and correct the state before continuing.");
      return;
    }
    const patch = Object.fromEntries(chosen.map(key => [
      key, key === "PROPERTY_STATE" ? values[key].trim().toUpperCase() : values[key].trim()
    ]));
    if (patch.PROPERTY_STATE && patch.PROPERTY_STATE !== loanState) {
      setError("Verify the property state against the selected loan state."); return;
    }
    running.current = true;
    setCreating(true); setError("");
    try {
      await onCreate(patch, loanState);
    } catch (err) {
      setError(err.message || "Unable to create a loan draft.");
    } finally { running.current = false; setCreating(false); }
  }

  return <section className="zdp-feature" aria-labelledby="zdp-title">
    <style>{`
      .zdp-feature{min-width:0;color:#121b37;font-family:inherit}
      .zdp-hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,.93fr);gap:32px;align-items:center;position:relative;overflow:hidden;background:radial-gradient(ellipse at 92% 8%,#4555e8 0%,transparent 57%),linear-gradient(125deg,#101638 0%,#18255c 70%,#253d95);padding:28px 32px;border-radius:20px;box-shadow:0 12px 28px #111c4920}
      .zdp-feature *{box-sizing:border-box}.zdp-hero-copy{min-width:0;color:white;padding:4px 0}
      .zdp-mark{display:flex;align-items:center;gap:9px;color:#c4ceff;font-size:11px;letter-spacing:.085em;text-transform:uppercase;font-weight:800;margin-bottom:13px}
      .zdp-mark>span{display:grid;place-items:center;width:33px;height:33px;border-radius:10px;background:#ffffff17;color:#e7eaff;border:1px solid #ffffff27}
      .zdp-hero-copy h2{font-size:clamp(27px,3.15vw,40px);line-height:1.1;letter-spacing:-.045em;margin:0 0 14px;font-weight:800;color:#fff}
      .zdp-hero-copy p{color:#dbe4ff;max-width:520px;font-size:14px;line-height:1.6;margin:0}
      .zdp-workflow{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:23px;color:#e2e9ff;font-size:12px;font-weight:650}
      .zdp-workflow>span{display:inline-flex;align-items:center;gap:6px}.zdp-workflow>svg{opacity:.55}.zdp-workflow b{width:19px;height:19px;border-radius:50%;display:grid;place-items:center;background:#ffffff1c;color:white;font-size:11px}
      .zdp-upload{min-width:0;background:white;border:1px solid #e0e5f2;border-radius:15px;padding:19px;box-shadow:0 18px 48px #08133245}
      .zdp-upload h3{margin:0 0 11px;font-size:15px;letter-spacing:-.02em;color:#172342}
      .zdp-drop{display:flex;align-items:center;gap:13px;min-width:0;padding:13px;border:1px dashed #bac6e7;border-radius:11px;background:#f7f9ff;text-align:left;transition:background .15s,border-color .15s;cursor:pointer}
      .zdp-drop.drag,.zdp-drop:hover{background:#eef2ff;border-color:#4944f2}.zdp-drop:focus-visible{outline:3px solid #8a9bff;outline-offset:2px}
      .zdp-upload-icon{background:#e9edff;color:#4238eb;width:42px;height:42px;display:grid;place-items:center;flex:none;border-radius:10px}
      .zdp-file-name{display:block;font-size:13px;font-weight:700;overflow-wrap:anywhere;color:#25304d}.zdp-file-hint{display:block;font-size:11px;color:#6b7895;margin-top:3px}.zdp-drop>div:nth-child(2){flex:1;min-width:0}
      .zdp-change{font-size:12px;font-weight:750;color:#4036df;flex:none}
      .zdp-consent{display:flex;align-items:flex-start;gap:8px;font-size:11.5px;line-height:1.4;color:#586681;margin:13px 0}
      .zdp-consent input,.zdp-field-select input{accent-color:#4338ed;flex:none;width:16px;height:16px;margin:1px 0 0;cursor:pointer}
      .zdp-primary{display:flex;align-items:center;justify-content:center;gap:8px;border:0;border-radius:9px;background:#3930eb;color:white;font-size:13px;font-weight:750;padding:11px 17px;min-height:40px;cursor:pointer}
      .zdp-primary:hover:not(:disabled){background:#2821d0}.zdp-primary:disabled{opacity:.45;cursor:not-allowed}.zdp-upload .zdp-primary{width:100%}
      .zdp-privacy{display:flex;gap:6px;align-items:center;justify-content:center;font-size:10.5px;color:#6b7895;margin:9px 0 0}
      .zdp-error{padding:11px 13px;border-radius:9px;background:#fff1f2;border:1px solid #fecdd3;color:#a51e35;font-size:13px;margin:13px 0 0}
      .zdp-upload-status{color:#4d56ad;font-size:11.5px;margin:8px 0 0}
      .zdp-review{margin-top:17px;background:white;border:1px solid #dfe5f0;border-radius:16px;padding:23px;box-shadow:0 6px 20px #08133209}
      .zdp-review-heading{display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-bottom:14px}
      .zdp-review h3{font-size:19px;letter-spacing:-.025em;margin:0 0 5px}.zdp-review h4{font-size:13px;margin:22px 0 10px}
      .zdp-copy{font-size:13px;line-height:1.55;color:#64718b;margin:0;max-width:640px}.zdp-count{border-radius:7px;padding:8px 11px;background:#eef2ff;color:#4036be;font-size:12px;font-weight:750}
      .zdp-warnings{margin:12px 0;background:#fffaeb;border:1px solid #f5dda0;border-radius:10px;padding:12px 16px;color:#87521c;font-size:12px;overflow-wrap:anywhere}
      .zdp-warnings ul{margin:8px 0 0;padding-left:18px}
      .zdp-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}
      .zdp-field{border:1px solid #e1e6ee;border-radius:10px;padding:13px;min-width:0}.zdp-field.is-selected{border-color:#a5a6ff;background:#f9f9ff}
      .zdp-field-select{display:flex;gap:8px;align-items:center;font-size:13px;font-weight:700;color:#182442}
      .zdp-field textarea,.zdp-state-select select{display:block;width:100%;border:1px solid #cdd5e4;border-radius:7px;padding:9px;font:inherit;font-size:13px;color:#192744;background:white;margin-top:8px;resize:vertical}
      .zdp-field p{font-size:13px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;margin:8px 0 0;color:#44546f}
      .zdp-evidence{font-size:11px;color:#63718c;line-height:1.5;overflow-wrap:anywhere;margin-top:8px}.zdp-evidence summary{cursor:pointer}
      .zdp-review-only{border-top:1px solid #e1e6ee;margin-top:20px;padding-top:12px}.zdp-review-only>summary{font-size:13px;font-weight:700;cursor:pointer;color:#273552}
      .zdp-review-only .zdp-fields{margin-top:13px}
      .zdp-create{display:flex;align-items:flex-end;gap:16px;flex-wrap:wrap;margin-top:21px;padding-top:20px;border-top:1px solid #e3e7ef}
      .zdp-state-select{flex:1;min-width:min(210px,100%);font-size:12px;font-weight:700;color:#41506b}.zdp-state-select select{max-width:320px}
      .zdp-create .zdp-primary{min-height:43px}.zdp-create-note{font-size:11.5px;color:#6a7890;margin:10px 0 0;line-height:1.5}
      .zdp-feature button:focus-visible,.zdp-feature input:focus-visible,.zdp-feature select:focus-visible,.zdp-feature textarea:focus-visible,.zdp-feature summary:focus-visible{outline:3px solid #9699ff;outline-offset:2px}
      @media(max-width:930px){.zdp-hero{grid-template-columns:1fr;gap:21px;padding:24px}.zdp-hero-copy h2{font-size:32px}.zdp-upload{max-width:none}}
      @media(max-width:560px){.zdp-hero{padding:18px;border-radius:15px}.zdp-hero-copy h2{font-size:27px}.zdp-upload{padding:14px}.zdp-workflow{gap:7px}.zdp-review{padding:15px}.zdp-fields{grid-template-columns:1fr}.zdp-create .zdp-primary{width:100%}.zdp-change{display:none}}
      @media(prefers-reduced-motion:reduce){.zdp-drop{transition:none}}
    `}</style>
    <div className="zdp-hero">
      <div className="zdp-hero-copy">
        <div className="zdp-mark"><span><Icon name="spark" size={19}/></span> AI prelim extraction</div>
        <h2 id="zdp-title">Turn title reports into loan drafts.</h2>
        <p>Drop in a preliminary title report to extract property details, parcel numbers and title information. Review the source, then prefill a new loan.</p>
        <div className="zdp-workflow" aria-label="Import workflow">
          <span><b>1</b> Upload</span><Icon name="arrow" size={14}/>
          <span><b>2</b> Review</span><Icon name="arrow" size={14}/>
          <span><b>3</b> Create loan</span>
        </div>
      </div>
      <div className="zdp-upload">
        <h3>Import preliminary title report</h3>
        <input ref={fileInput} type="file" accept="application/pdf,.pdf" hidden disabled={busy || creating}
          onChange={e => reset(e.target.files?.[0] || null)}/>
        <div className={`zdp-drop ${dragging ? "drag" : ""}`} role="button" tabIndex={busy || creating ? -1 : 0}
          aria-disabled={busy || creating} aria-label="Choose or drop a PDF title report"
          onClick={() => !running.current && fileInput.current?.click()}
          onKeyDown={e => {if (["Enter"," "].includes(e.key)) {e.preventDefault();if(!running.current) fileInput.current?.click();}}}
          onDragOver={e => {e.preventDefault(); if(!running.current) setDragging(true);}}
          onDragLeave={e => {e.preventDefault();setDragging(false);}}
          onDrop={e => {e.preventDefault();setDragging(false);if(!running.current) reset(e.dataTransfer.files?.[0] || null);}}>
          <span className="zdp-upload-icon"><Icon name={file ? "file" : "upload"} size={22}/></span>
          <div><span className="zdp-file-name">{file ? file.name : "Choose or drop a PDF"}</span>
            <span className="zdp-file-hint">{file ? `${(file.size / 1024 / 1024).toFixed(2)} MB · PDF` : "PDF only · Up to 10 MB / 40 pages"}</span></div>
          <span className="zdp-change">{file ? "Change" : "Browse"}</span>
        </div>
        <label className="zdp-consent">
          <input type="checkbox" checked={consent} disabled={busy || creating} onChange={e=>setConsent(e.target.checked)}/>
          I am authorized to process this report and understand it will be sent to OpenAI for extraction.
        </label>
        <button type="button" className="zdp-primary" onClick={extract} disabled={!file || !consent || busy || creating}>
          <Icon name="spark" size={17}/>{busy ? "Extracting information…" : result ? "Extract again" : "Extract information"}
        </button>
        {busy && <p className="zdp-upload-status" role="status">Reading the PDF. This may take up to a minute or more.</p>}
        <p className="zdp-privacy"><Icon name="lock" size={12}/> Review required before loan creation</p>
        {!result && error && <p className="zdp-error" role="alert">{error}</p>}
      </div>
    </div>

    {result && <section className="zdp-review" ref={reviewRef} aria-labelledby="zdp-review-heading">
      <div className="zdp-review-heading">
        <div><h3 id="zdp-review-heading">Review extracted information</h3>
          <p className="zdp-copy">Compare each suggestion with the original PDF, correct it if necessary, and select only the fields you want to use. Nothing is automatically applied.</p>
        </div>
        <span className="zdp-count">{found} fields extracted · {chosen.length} selected</span>
      </div>
      {result.warnings.length > 0 && <div className="zdp-warnings"><strong>Review warnings</strong><ul>{result.warnings.map((warning,i)=><li key={i}>{warning}</li>)}</ul></div>}
      <h4>Property details</h4>
      <div className="zdp-fields">
        {IMPORTABLE.filter(key => Object.hasOwn(result.fields,key)).map(key=>{
          const row = result.fields[key], canApply = eligible(key);
          return <article className={`zdp-field ${selected[key] ? "is-selected" : ""}`} key={key}>
            <label className="zdp-field-select">
              {canApply && <input type="checkbox" checked={!!selected[key]} disabled={creating || !values[key]?.trim()} onChange={e=>setSelected(prev=>({...prev,[key]:e.target.checked}))}/>}
              {LABELS[key]}
            </label>
            {canApply ? <textarea rows={key==="PROPERTY_ADDRESS"?2:1} aria-label={LABELS[key]} disabled={creating} value={values[key] || ""}
              placeholder="Not found — enter only if verified" onChange={e=>{setValues(prev=>({...prev,[key]:e.target.value}));setSelected(prev=>({...prev,[key]:false}));}}/> : <p>{row.value || "Not found"}</p>}
            {row.page && <details className="zdp-evidence"><summary>PDF page {row.page} · View source excerpt</summary><p>{row.evidence || "Compare with the source PDF."}</p></details>}
          </article>;
        })}
      </div>
      <details className="zdp-review-only">
        <summary>Other title details — review only</summary>
        <p className="zdp-copy" style={{marginTop:10}}>Record owners and current vesting do not establish borrower identity. Recorded liens are not payoff balances. These values will not be imported.</p>
        <div className="zdp-fields">{Object.entries(result.fields).filter(([key])=>!IMPORTABLE.includes(key)).map(([key,row])=><article className="zdp-field" key={key}>
          <strong style={{fontSize:13}}>{LABELS[key]}</strong><p>{row.value || "Not found"}</p>
          {row.page && <details className="zdp-evidence"><summary>PDF page {row.page} · View source excerpt</summary><p>{row.evidence || "Compare with the source PDF."}</p></details>}
        </article>)}</div>
      </details>
      <div className="zdp-create">
        <label className="zdp-state-select">Confirm loan document state
          <select value={loanState} disabled={creating} onChange={e=>setLoanState(e.target.value)}>
            <option value="">Select state</option>
            {Object.entries(STATES).map(([key,name])=><option value={key} key={key}>{name}</option>)}
          </select>
        </label>
        <button type="button" className="zdp-primary" disabled={creating || busy || !chosen.length || !loanState || stateMismatch} onClick={createDraft}>
          {creating ? "Creating draft…" : "Create loan with selected fields"}<Icon name="arrow" size={16}/>
        </button>
      </div>
      {stateMismatch && <p className="zdp-error" role="alert">The extracted property state does not match the selected loan state. Verify it against the report before continuing.</p>}
      {error && <p className="zdp-error" role="alert">{error}</p>}
      <p className="zdp-create-note">A new loan is created; your existing records are not overwritten. Verify the prefilled information and enter the remaining loan details, then save in Loan Information. AI output and source excerpts may be inaccurate.</p>
    </section>}
  </section>;
}
