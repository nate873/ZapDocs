import { useCallback, useEffect, useRef, useState } from "react";
import { ZapDocsLogo } from "./Header.jsx";

const displayDate = value => value ? new Date(value).toLocaleString() : "—";
const statusOf = (row, invite = false) => row.revoked_at ? "Revoked"
  : invite && row.redeemed_at ? "Redeemed"
  : (row.expires_at && new Date(row.expires_at).getTime() <= Date.now()) ||
    (invite && row.beta_expires_at && new Date(row.beta_expires_at).getTime() <= Date.now())
    ? "Expired" : invite ? "Pending" : "Active";
const inviteLink = id => new URL("/beta?invite=" + encodeURIComponent(id), window.location.origin).href;

export default function AdminDashboard({ apiJson, user, onHome, onSignOut }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [days, setDays] = useState(14);
  const [end, setEnd] = useState("");
  const [newLink, setNewLink] = useState("");
  const [editing, setEditing] = useState(null);
  const [memberEnd, setMemberEnd] = useState("");
  const [search, setSearch] = useState("");
  const requestId = useRef(0);
  const mutation = useRef(false);

  const refresh = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true); setError("");
    try {
      const result = await apiJson("/api/admin/beta");
      if (!Array.isArray(result?.invites) || !Array.isArray(result?.members)) throw new Error("Invalid administration response.");
      if (id === requestId.current) setData(result);
    } catch (err) {
      if (id === requestId.current) { setData(null); setError(err.message || "Unable to load administration."); }
    } finally { if (id === requestId.current) setLoading(false); }
  }, [apiJson]);

  useEffect(() => { refresh(); return () => { ++requestId.current; }; }, [refresh]);

  async function mutate(path, body, success) {
    if (mutation.current || !data) return;
    mutation.current = true; setBusy(true); setError(""); setNotice("");
    try {
      const result = await apiJson(path, { method: "POST", body: JSON.stringify(body) });
      success(result);
      await refresh();
    } catch (err) { setError(err.message || "Could not save changes."); }
    finally { mutation.current = false; setBusy(false); }
  }

  function create(event) {
    event.preventDefault();
    if (!email.trim()) return;
    mutate("/api/admin/beta/invites", {
      email: email.trim(), company_name: company.trim(), valid_days: Number(days), beta_end_date: end || null,
    }, result => {
      if (!result?.id) throw new Error("Invitation response did not include an ID. Refresh before retrying.");
      setNewLink(inviteLink(result.id));
      setNotice("Invitation created. Send this link privately to the approved email address.");
      setEmail(""); setCompany(""); setEnd("");
    });
  }

  async function copy(link) {
    try { await navigator.clipboard.writeText(link); setNotice("Invitation link copied."); }
    catch { setNotice("Clipboard unavailable. Select and copy this link manually."); setNewLink(link); }
  }

  const filter = row => [row.email, row.company_name].some(value => String(value || "").toLowerCase().includes(search.trim().toLowerCase()));
  const members = data?.members || [];
  const invites = data?.invites || [];
  const active = members.filter(row => statusOf(row) === "Active").length;
  const pending = invites.filter(row => statusOf(row,true) === "Pending").length;
  const updateMember = (row, action) => {
    if (action === "revoke" && !window.confirm("Revoke this complimentary membership? Paid subscriptions are unaffected.")) return;
    mutate("/api/admin/beta/members/" + row.user_id, {action, beta_end_date: memberEnd || null}, () => {
      setEditing(null); setMemberEnd(""); setNotice(action === "revoke" ? "Beta membership revoked." : "Beta membership updated.");
    });
  };

  return <div className="zadmin">
    <style>{`
      .zadmin{min-height:100vh;background:#f5f7fb;color:#18233f;font-family:Inter,system-ui,sans-serif}
      .zadmin *{box-sizing:border-box}.zadmin h1,.zadmin h2,.zadmin p{margin:0}.zadmin h1{font-size:30px;letter-spacing:-.04em}.zadmin h2{font-size:18px;letter-spacing:-.02em}.zadmin p{font-size:13px;line-height:1.6;color:#65728a}
      .zadmin header{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;background:white;border-bottom:1px solid #e1e7f0;padding:14px 26px}
      .zadmin main{max-width:1180px;margin:0 auto;padding:30px 20px 60px}.za-row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
      .za-panel{background:white;border:1px solid #e0e6f0;border-radius:14px;padding:20px;margin:20px 0;box-shadow:0 5px 22px #18233f06}
      .za-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:18px}.za-metric{background:white;border:1px solid #e0e6f0;border-radius:12px;padding:16px}.za-metric strong{display:block;font-size:27px;margin-top:5px}
      .za-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:15px;margin-top:17px}.za-form label,.za-edit label{font-size:12px;font-weight:650;display:grid;gap:6px}
      .zadmin input{font:inherit;font-size:14px;border:1px solid #d1daea;border-radius:8px;min-width:0;min-height:40px;padding:9px 11px;width:100%;background:white;color:#18233f}
      .zadmin button,.za-link{font:inherit;font-weight:700;font-size:12px;border:1px solid #d1daea;background:white;color:#34415d;padding:9px 12px;border-radius:8px;cursor:pointer;text-decoration:none;white-space:nowrap}
      .zadmin button.primary{background:#3930eb;color:white;border-color:#3930eb}.zadmin button.danger{color:#a51d35}.zadmin button:disabled{opacity:.5;cursor:not-allowed}
      .za-alert{border:1px solid #ffd1d6;background:#fff0f1;color:#a51d35;padding:12px;border-radius:9px;margin-top:15px;overflow-wrap:anywhere}
      .za-note{border:1px solid #cdebdc;background:#eaf8f0;color:#176b50;padding:12px;border-radius:9px;margin-top:15px;overflow-wrap:anywhere}
      .za-table{overflow-x:auto;margin-top:12px}.za-table table{width:100%;border-collapse:collapse;font-size:13px;text-align:left;min-width:720px}.za-table th{font-size:11px;color:#65728a;text-transform:uppercase;letter-spacing:.03em;background:#f7f8fc}.za-table th,.za-table td{padding:11px 9px;border-bottom:1px solid #e7ebf3;vertical-align:top}.za-table td small{display:block;color:#65728a;margin-top:3px;overflow-wrap:anywhere;max-width:260px}.za-badge{display:inline-block;background:#edf0f7;color:#596780;border-radius:99px;padding:4px 8px;font-size:11px;font-weight:700}.za-badge.active,.za-badge.redeemed{background:#e1f5eb;color:#176b50}.za-badge.pending{background:#eceaff;color:#3930eb}
      .za-edit{display:grid;gap:8px;margin-top:8px}.za-actions{display:flex;gap:6px;flex-wrap:wrap}.za-input-short{max-width:300px}
      .zadmin :is(input,button,a):focus-visible{outline:3px solid #9ea2ff;outline-offset:2px}
      @media(max-width:650px){.zadmin main{padding:20px 12px}.za-form{grid-template-columns:1fr}.za-metrics{grid-template-columns:1fr}.za-panel{padding:15px}}
    `}</style>
    <header><ZapDocsLogo width={156} height={44}/><div className="za-actions"><a className="za-link" href="/app">Workspace</a><button onClick={onHome}>Website</button><button onClick={onSignOut}>Sign out</button></div></header>
    <main>
      <div className="za-row"><div><h1>Beta administration</h1><p>Signed in as {user.email}</p></div><button onClick={refresh} disabled={loading || busy}>{loading ? "Loading…" : "Refresh"}</button></div>
      {error && <div className="za-alert" role="alert">{error}</div>}
      {notice && <div className="za-note" role="status">{notice}</div>}
      {loading && !data && <p role="status" style={{marginTop:18}}>Checking administrator access…</p>}
      {data && <>
        <div className="za-metrics">
          <div className="za-metric"><p>Active Beta grants</p><strong>{active}</strong></div>
          <div className="za-metric"><p>Pending invitations</p><strong>{pending}</strong></div>
          <div className="za-metric"><p>Beta grant records</p><strong>{members.length}</strong></div>
        </div>
        <section className="za-panel">
          <h2>Create a Beta invitation</h2>
          <p style={{marginTop:6}}>Only the invited, verified email address can activate complimentary access. Reissuing an invitation replaces any pending one for that email.</p>
          <form className="za-form" onSubmit={create}>
            <label>Business email<input type="email" required maxLength={254} value={email} onChange={event=>setEmail(event.target.value)} placeholder="lender@company.com" disabled={busy}/></label>
            <label>Company name<input maxLength={200} value={company} onChange={event=>setCompany(event.target.value)} placeholder="Company name" disabled={busy}/></label>
            <label>Invitation validity (days)<input type="number" min={1} max={90} step={1} required value={days} onChange={event=>setDays(event.target.value)} disabled={busy}/></label>
            <label>Beta access ends at midnight UTC (optional)<input type="date" value={end} onChange={event=>setEnd(event.target.value)} disabled={busy}/><p>Leave blank for no fixed expiration.</p></label>
            <div><button type="submit" className="primary" disabled={busy || loading}>{busy ? "Saving…" : "Create invitation"}</button></div>
          </form>
          {newLink && <div style={{marginTop:16}}><label htmlFor="za-new-link">Invitation link</label><div className="za-row" style={{marginTop:7}}><input id="za-new-link" value={newLink} readOnly onFocus={e=>e.target.select()} style={{flex:1}}/><button onClick={()=>copy(newLink)}>Copy link</button></div></div>}
        </section>
        <div className="za-row"><h2>Accounts and invitations</h2><input className="za-input-short" aria-label="Search accounts and invitations" placeholder="Search email or company" value={search} onChange={e=>setSearch(e.target.value)}/></div>
        <section className="za-panel">
          <h2>Beta members</h2><p>Saved loans are record counts, not document-generation usage. A Beta grant is independent of any paid Stripe subscription.</p>
          <div className="za-table"><table><thead><tr><th>Member</th><th>Grant</th><th>Access ends</th><th>Saved loans</th><th>Last sign-in</th><th>Actions</th></tr></thead><tbody>
            {members.filter(filter).map(row=>{const state=statusOf(row); return <tr key={row.user_id}><td><strong>{row.company_name || row.email}</strong><small>{row.email}</small></td><td><span className={"za-badge "+state.toLowerCase()}>{state}</span></td><td>{row.expires_at ? displayDate(row.expires_at) : "No expiration"}</td><td>{row.saved_loans}</td><td>{displayDate(row.last_sign_in_at)}</td><td>
              <div className="za-actions"><button disabled={busy || loading} onClick={()=>{setEditing(row.user_id);setMemberEnd(row.expires_at && new Date(row.expires_at)>new Date() ? row.expires_at.slice(0,10) : "");}}>Edit / restore</button>{state!=="Revoked" && <button className="danger" disabled={busy || loading} onClick={()=>updateMember(row,"revoke")}>Revoke</button>}</div>
              {editing===row.user_id && <div className="za-edit"><label>New end date (UTC)<input type="date" value={memberEnd} onChange={e=>setMemberEnd(e.target.value)} disabled={busy}/></label><p>Blank restores indefinite access.</p><div className="za-actions"><button className="primary" disabled={busy || loading} onClick={()=>updateMember(row,"extend")}>Save grant</button><button onClick={()=>setEditing(null)} disabled={busy}>Cancel</button></div></div>}
              </td></tr>;})}
            {!members.filter(filter).length && <tr><td colSpan={6}>No matching members.</td></tr>}
          </tbody></table></div>
        </section>
        <section className="za-panel">
          <h2>Invitations</h2><div className="za-table"><table><thead><tr><th>Invited email</th><th>Status</th><th>Invite expires</th><th>Beta access ends</th><th>Actions</th></tr></thead><tbody>
            {invites.filter(filter).map(row=>{const state=statusOf(row,true);return <tr key={row.id}><td><strong>{row.email}</strong><small>{row.company_name}</small></td><td><span className={"za-badge "+state.toLowerCase()}>{state}</span></td><td>{displayDate(row.expires_at)}</td><td>{row.beta_expires_at ? displayDate(row.beta_expires_at) : "No expiration"}</td><td><div className="za-actions">{state==="Pending" && <><button onClick={()=>copy(inviteLink(row.id))}>Copy link</button><button className="danger" disabled={busy || loading} onClick={()=>{if(window.confirm("Revoke this unredeemed invitation?")) mutate("/api/admin/beta/invites/"+row.id+"/revoke",{},()=>setNotice("Invitation revoked."));}}>Revoke</button></>}</div></td></tr>;})}
            {!invites.filter(filter).length && <tr><td colSpan={5}>No matching invitations.</td></tr>}
          </tbody></table></div>
        </section>
        <p>Showing up to 500 newest invitations and 500 Beta members. Changes are recorded in the server-side audit log.</p>
      </>}
    </main>
  </div>;
}
