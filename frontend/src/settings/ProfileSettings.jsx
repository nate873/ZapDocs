import {useState} from 'react';
export default function ProfileSettings({supabase,user}) {
 const meta=user.user_metadata||{};
 const [form,setForm]=useState({full_name:meta.full_name||meta.name||'',phone:meta.phone||'',company:meta.company||'',job_title:meta.job_title||''});
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
 async function save(e){e.preventDefault();setBusy(true);setMessage('');setError('');try{const {error}=await supabase.auth.updateUser({data:form});if(error)throw error;setMessage('Profile saved.');}catch(e){setError(e.message)}finally{setBusy(false)}}
 return <><h3>My profile</h3><p>Update your personal and business contact information.</p><form onSubmit={save}><div className="zs-fields">{[['full_name','Full name'],['phone','Phone number'],['company','Company'],['job_title','Job title']].map(([k,l])=><label key={k}>{l}<input value={form[k]} maxLength={160} onChange={e=>setForm({...form,[k]:e.target.value})}/></label>)}<label>Email address<input value={user.email||''} readOnly/><small>Your sign-in email is managed by authentication.</small></label></div>{error&&<div role="alert" className="zs-error">{error}</div>}{message&&<div role="status" className="zs-note">{message}</div>}<button className="zs-primary" disabled={busy}>{busy?'Saving…':'Save changes'}</button></form></>
}
