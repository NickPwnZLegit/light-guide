import React, { useState } from 'react';
import { ShieldCheck, CheckCircle2, XCircle, ExternalLink, LockKeyhole, Download } from 'lucide-react';

export default function ReviewerPortal({ownerToken}) {
  const role=ownerToken?'developer':'lightchain';
  const [credential,setToken]=useState('');
  const token=ownerToken||credential;
  const [intake,setIntake]=useState(false);
  React.useEffect(()=>{if(ownerToken)load()},[ownerToken]);
  const [submissions,setSubmissions]=useState([]);
  const [notes,setNotes]=useState({});
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [error,setError]=useState('');
  async function load() {
    setBusy(true);setError('');setMessage('');
    try {
      const response=await fetch('/api/submissions?role='+role,{headers:{authorization:'Bearer '+token}});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||'Unable to load review queue.');
      setIntake(data.intake);setSubmissions(data.submissions||[]);setMessage('Review queue refreshed.');
    } catch(e){setSubmissions([]);setError(e.message||'Unable to load review queue.');}
    finally{setBusy(false);}
  }
  async function downloadFile(file) {
    try { const response=await fetch('/api/submission-file?role='+role+'&pathname='+encodeURIComponent(file.pathname),{headers:{authorization:'Bearer '+token}}); if(!response.ok) throw new Error('Private file download failed.'); const blob=await response.blob(); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=file.name||'evidence'; a.click(); URL.revokeObjectURL(url); } catch(e){setError(e.message||'Unable to download file.');}
  }
  async function decide(id,decision) {
    if(!window.confirm('Record a permanent '+decision+' decision for this project?'))return;
    setBusy(true);setError('');setMessage('');
    try {
      const response=await fetch('/api/submissions',{method:'PATCH',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify({id,role,decision,note:notes[id]||''})});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||'Unable to save decision.');
      setMessage('Your '+role+' decision was recorded.');await load();
    }catch(e){setError(e.message||'Unable to save review decision.');}
    finally{setBusy(false);}
  }
  return <section className="reviewer-page">
    {ownerToken?<><h2>Private project submissions</h2>
      <p>Each application needs your authorization and independent team approval. Decisions cannot be changed. Approval does not publish a listing.</p>
      <button type="button" disabled={busy} onClick={load}>Refresh inbox</button>
      {message&&<p>{submissions.filter(x=>x.reviewStatus==='pending').length} pending · {submissions.length} total · Intake {intake?'open':'paused'}</p>}
    </>:<div className="reviewer-login"><h1>Team review</h1>
      <a href="#journey/profile">Administrator wallet inbox →</a>
      <label>Team reviewer token<input type="password" autoComplete="off" disabled={busy} value={credential} onChange={e=>{setToken(e.target.value);setSubmissions([]);setNotes({})}}/></label>
      <button type="button" onClick={load} disabled={busy||!token.trim()}><LockKeyhole size={16}/> Unlock team queue</button>
    </div>}
    {message&&<p className="reviewer-message">{message}</p>}{error&&<p className="submission-error">{error}</p>}
    <div className="reviewer-list">{submissions.map(item=><article className="review-card" key={item.id}>
      <div className="review-card-head"><div><span className="eyebrow">{item.network==='mainnet'?'LIGHTCHAIN MAINNET':'LIGHTCHAIN TESTNET'} · {item.chainId}</span><h2>{item.name}</h2></div><span className={'review-status '+item.reviewStatus}>{item.reviewStatus.toUpperCase()}</span></div>
      <p>{item.description}</p><p><a href={item.url} target="_blank" rel="noreferrer">{item.url} <ExternalLink size={13}/></a></p>
      <dl><dt>Contact</dt><dd>{item.contact||'None supplied'}</dd>
      <dt>Documentation</dt><dd>{item.docs||'None supplied'}</dd>
      <dt>Repository</dt><dd>{item.repository||'None supplied'}</dd>
      <dt>Contract</dt><dd><code>{item.contract}</code></dd><dt>Evidence transaction</dt><dd><code>{item.transaction}</code></dd><dt>Submitted</dt><dd>{new Date(item.submittedAt).toLocaleString()}</dd></dl>
      <div className="review-files"><b>Supporting evidence</b>{item.files?.length?item.files.map(file=><div className="review-file-row" key={file.pathname}><span>{file.name} · {(file.size/1024/1024).toFixed(2)} MB</span><button type="button" onClick={()=>downloadFile(file)}><Download size={14}/> Download securely</button></div>):<small>No files attached.</small>}</div>
      <div className="review-decisions"><span>Administrator: {item.approvals?.developer?.decision||'Pending'}</span><span>Team: {item.approvals?.lightchain?.decision||'Pending'}</span></div>
      {item.approvals?.[role]?<p className="reviewer-message">Your role's decision is already recorded and cannot be changed.</p>:<><label>Review note<textarea rows={3} value={notes[item.id]||''} onChange={e=>setNotes(current=>({...current,[item.id]:e.target.value}))} placeholder="Record verification findings or reasons for rejection."/></label><div className="review-actions"><button type="button" disabled={busy} onClick={()=>decide(item.id,'approve')}><CheckCircle2 size={16}/> Approve</button><button type="button" disabled={busy} onClick={()=>decide(item.id,'reject')}><XCircle size={16}/> Reject</button></div></>}
    </article>)}</div>
    <aside className="submission-policy"><ShieldCheck size={20}/><p><b>Evidence review is not automatic.</b><br/>Reviewers must independently confirm the Lightchain deployment or integration. A valid-looking address and transaction hash alone do not prove that a project belongs to Lightchain. This portal records reviewer decisions but does not independently verify contracts.</p></aside>
  </section>;
}


