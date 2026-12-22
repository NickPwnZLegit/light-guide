import React,{useEffect,useState} from 'react';

// Admin-only UI; the API independently checks the signed session for every access.
export default function TeachIntelligence({project,session,question,onExpired}) {
  const [entries,setEntries]=useState([]),[draft,setDraft]=useState({title:'',text:'',active:true});
  const [busy,setBusy]=useState(false),[notice,setNotice]=useState('');
  async function request(action,fields={},signal) {
    const response=await fetch('/api/questions',{method:'POST',signal,
      headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.token},
      body:JSON.stringify({action,project,...fields})});
    const data=await response.json();
    if(response.status===403)onExpired();
    if(!response.ok)throw Error(data.error||'Knowledge unavailable.');
    return data;
  }
  useEffect(()=>{
    const controller=new AbortController();
    setBusy(true);
    request('knowledge-list',{},controller.signal).then(data=>{if(!controller.signal.aborted)setEntries(data.entries)})
      .catch(e=>{if(!controller.signal.aborted)setNotice(e.message)})
      .finally(()=>{if(!controller.signal.aborted)setBusy(false)});
    return ()=>controller.abort();
  },[project,session.token]);
  useEffect(()=>{if(question)setDraft({title:question.slice(0,250),text:'',active:true})},[question]);
  function edit(entry) {
    const r=entry.revisions.at(-1);
    setDraft({id:entry.id,revision:entry.revisions.length,title:r.title,text:r.text,active:r.active});
    setNotice('');
  }
  async function save(event) {
    event.preventDefault();setBusy(true);setNotice('');
    try {
      const result=await request('knowledge-save',draft);
      setEntries(result.entries);setDraft({title:'',text:'',active:true});
      setNotice('Knowledge saved. Relevant future questions can retrieve the latest enabled revision.');
    } catch(e){setNotice(e.message)}
    finally{setBusy(false)}
  }
  return <section className="qa-knowledge" aria-label="Teach Intelligence">
    <h5>Additional project knowledge</h5>
    <p>Publish project knowledge for free directory answers and advanced AI. Only enter information intended for public use.</p>
    <form onSubmit={save}>
      <label className="qa-field">Topic or question<input required maxLength={250} value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></label>
      <label className="qa-field">Public answer<textarea required rows={4} maxLength={16000} value={draft.text} onChange={e=>setDraft({...draft,text:e.target.value})}/></label>
      <label className="qa-learning"><input type="checkbox" checked={draft.active} onChange={e=>setDraft({...draft,active:e.target.checked})}/><span>Available to Intelligence</span></label>
      <button disabled={busy||!draft.title.trim()||!draft.text.trim()}>{draft.id?'Save correction':'Publish knowledge'}</button>
      {draft.id&&<button type="button" onClick={()=>setDraft({title:'',text:'',active:true})}>Cancel edit</button>}
    </form>
    {notice&&<p role="status">{notice}</p>}
    {entries.map(entry=>{const r=entry.revisions.at(-1);return <article key={entry.id}>
      <b>{r.title}</b><small>{r.active?'Enabled':'Disabled'} · {new Date(r.created).toLocaleDateString()} · {entry.revisions.length} revision(s)</small>
      <p>{r.text}</p><button disabled={busy} onClick={()=>edit(entry)}>Edit or disable</button>
      <details><summary>Revision history</summary>{entry.revisions.map((rev,i)=><div key={i}><small>{new Date(rev.created).toLocaleString()} · {rev.active?'Enabled':'Disabled'}</small><p>{rev.title}: {rev.text}</p></div>)}</details>
    </article>})}
  </section>;
}
