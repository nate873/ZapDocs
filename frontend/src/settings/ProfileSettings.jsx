import { useState } from "react";
import { CompanyFields, companyValues, companyPayload } from "../Onboarding.jsx";

export default function ProfileSettings({ supabase, user }) {
  const [form, setForm] = useState(() => companyValues(user));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function save(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const data = companyPayload(form);
      const { error: saveError } = await supabase.auth.updateUser({ data });
      if (saveError) throw saveError;
      setForm(companyValues({ user_metadata: data }));
      setMessage("Profile saved.");
    } catch (err) {
      setError(err.message || "Unable to save profile.");
    } finally {
      setBusy(false);
    }
  }

  return <>
    <h3>My profile</h3>
    <p>Manage your personal and company information.</p>
    <form onSubmit={save}>
      <CompanyFields values={form} onChange={setForm} className="zs-fields" disabled={busy}/>
      <div className="zs-fields">
        <label>Email address
          <input value={user.email || ""} readOnly/>
          <small>Your sign-in email is managed by authentication.</small>
        </label>
      </div>
      {error && <div role="alert" className="zs-error">{error}</div>}
      {message && <div role="status" className="zs-note">{message}</div>}
      <button type="submit" className="zs-primary" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
    </form>
  </>;
}
