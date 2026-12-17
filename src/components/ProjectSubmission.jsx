import React, { useState } from 'react';
import { ClipboardCopy, CheckCircle2, Send, ShieldCheck } from 'lucide-react';

export default function ProjectSubmission({categories,networks}) {
  const [form,setForm]=useState({name:'',url:'',network:'',description:'',contact:'',status:'',categories:[]});
  const [draft,setDraft]=useState('');
  const [copied,setCopied]=useState(false);
  const [error,setError]=useState('');
  const update=(key,value)=>setForm(current=>({...current,[key]:value}));
  const toggleCategory=id=>setForm(current=>({...current,categories:current.categories.includes(id)?current.categories.filter(x=>x!==id):[...current.categories,id]}));
  function prepare(event){
    event.preventDefault();setError('');setCopied(false);
    if(!form.name.trim()||!form.url.trim()||!form.description.trim()||!form.categories.length){setError('Please provide a project name, official website, description, and at least one category.');return;}
    try {const parsed=new URL(form.url);if(!['http:','https:'].includes(parsed.protocol))throw new Error();}catch{setError('Enter a valid official website URL beginning with https://');return;}
    const text=[
      'LIGHT OF HOPE GUIDE · PROJECT SUBMISSION',
      'Review status: UNREVIEWED · NOT PUBLISHED',
      '',
      'Project: '+form.name.trim(),
      'Official website: '+form.url.trim(),
      'Network: '+(networks.find(n=>n.id===form.network)?.name||'Not specified'),
      'Categories: '+form.categories.map(id=>categories.find(c=>c.id===id)?.name||id).join(', '),
      'Current status: '+(form.status||'Not specified'),
      'Description: '+form.description.trim(),
      'Contact: '+(form.contact.trim()||'Not provided'),
      '',
      'I confirm that I am authorized to submit this public project information and that the links are official.'
    ].join('\n');
    setDraft(text);
  }
  async function copy(){try{await navigator.clipboard.writeText(draft);setCopied(true);}catch{setCopied(false);}}
  return <section className="submission-page">
    <div className="submission-heading"><span className="eyebrow">GROW THE DIRECTORY</span><h1>Submit a <em>project.</em></h1><p>Share a public project, choose the categories that describe it, and prepare it for editorial review. Submissions are not automatically published or endorsed.</p></div>
    <form className="submission-form" onSubmit={prepare}>
      <label>Project name<input value={form.name} onChange={e=>update('name',e.target.value)} placeholder="Project or application name" required maxLength={100}/></label>
      <label>Official website<input type="url" value={form.url} onChange={e=>update('url',e.target.value)} placeholder="https://example.org" required maxLength={300}/></label>
      <label>Network / ecosystem<select value={form.network} onChange={e=>update('network',e.target.value)}><option value="">Select a network (optional)</option>{networks.map(n=><option key={n.id} value={n.id}>{n.name}</option>)}</select></label>
      <fieldset><legend>Choose all relevant categories</legend><div className="submission-categories">{categories.map(c=><label className="submission-check" key={c.id}><input type="checkbox" checked={form.categories.includes(c.id)} onChange={()=>toggleCategory(c.id)}/><span>{c.name}</span></label>)}</div></fieldset>
      <label>Current project status<select value={form.status} onChange={e=>update('status',e.target.value)}><option value="">Select status</option><option>Live</option><option>Beta / Testnet</option><option>In development</option><option>Research</option><option>Archived / discontinued</option></select></label>
      <label>Project description<textarea value={form.description} onChange={e=>update('description',e.target.value)} placeholder="What does the project do? Who is it for? What is currently available?" required maxLength={1500} rows={5}/></label>
      <label>Contact for follow-up (optional)<input value={form.contact} onChange={e=>update('contact',e.target.value)} placeholder="Public email or contact page" maxLength={200}/></label>
      {error&&<p className="submission-error">{error}</p>}
      <button className="scanner-submit" type="submit"><Send size={16}/> Prepare submission</button>
    </form>
    {draft&&<div className="submission-draft"><div className="draft-heading"><CheckCircle2 size={20}/><b>Submission draft prepared</b></div><p>This prototype does not yet transmit or store submissions. Copy this draft and send it through the Guide's designated submission channel once that channel is enabled.</p><pre>{draft}</pre><button className="scanner-submit" type="button" onClick={copy}><ClipboardCopy size={16}/>{copied?'Copied':'Copy submission'}</button></div>}
    <aside className="submission-policy"><ShieldCheck size={20}/><p><b>Review before listing</b><br/>Every submission should have official links, clear project status, and accurate category selection. Reviewers must verify the project identity and distinguish verified facts from publisher-provided claims. No wallet connection, private key, or seed phrase is ever required.</p></aside>
  </section>;
}