import React, { useState } from 'react';
import { ClipboardCopy, CheckCircle2, Send, ShieldCheck } from 'lucide-react';

export default function ProjectSubmission({categories}) {
  const [form,setForm]=useState({name:'',url:'',description:'',contact:'',status:'',categories:[]});
  const [draft,setDraft]=useState('');
  const [copied,setCopied]=useState(false);
  const [error,setError]=useState('');
  const update=(key,value)=>setForm(current=>({...current,[key]:value}));
  const toggleCategory=id=>setForm(current=>({...current,categories:current.categories.includes(id)?current.categories.filter(x=>x!==id):[...current.categories,id]}));
  function prepare(event){
    event.preventDefault();setError('');setCopied(false);
    if(!form.name.trim()||!form.url.trim()||!form.description.trim()||!form.categories.length){setError('Please provide a project name, official website, description, and at least one category.');return;}
    try {const parsed=new URL(form.url);if(parsed.protocol!=='https:')throw new Error();}catch{setError('Enter a valid official HTTPS website URL.');return;}
    const text=[
      'LIGHT OF HOPE GUIDE · LIGHTCHAIN PROJECT SUBMISSION',
      'Review status: UNREVIEWED · NOT APPROVED · NOT PUBLISHED',
      'Ecosystem: Lightchain',
      '',
      'Project: '+form.name.trim(),
      'Official website: '+form.url.trim(),
      'Categories: '+form.categories.map(id=>categories.find(c=>c.id===id)?.name||id).join(', '),
      'Current status: '+(form.status||'Not specified'),
      'Description: '+form.description.trim(),
      'Contact: '+(form.contact.trim()||'Not provided'),
      '',
      'Approval requirement: This submission is a request for Lightchain review. It will not appear in the public directory unless it is already listed in the official Lightchain dApp Hub or both the Guide developer and Lightchain explicitly approve it. Submitting does not imply approval, verification, endorsement, or publication.'
    ].join('\n');
    setDraft(text);
  }
  async function copy(){try{await navigator.clipboard.writeText(draft);setCopied(true);}catch{setCopied(false);}}
  return <section className="submission-page">
    <div className="submission-heading"><span className="eyebrow">LIGHTCHAIN ECOSYSTEM</span><h1>Submit a <em>project.</em></h1><p>Request consideration for the Lightchain directory. All submissions remain private drafts in this prototype and require Lightchain approval before public listing.</p></div>
    <form className="submission-form" onSubmit={prepare}>
      <div className="network-status"><b>Network: Lightchain</b><span>Only Lightchain projects are accepted through this form.</span></div>
      <label>Project name<input value={form.name} onChange={e=>update('name',e.target.value)} placeholder="Project or application name" required maxLength={100}/></label>
      <label>Official website<input type="url" value={form.url} onChange={e=>update('url',e.target.value)} placeholder="https://example.org" required maxLength={300}/></label>
      <fieldset><legend>Choose all relevant categories</legend><div className="submission-categories">{categories.map(c=><label className="submission-check" key={c.id}><input type="checkbox" checked={form.categories.includes(c.id)} onChange={()=>toggleCategory(c.id)}/><span>{c.name}</span></label>)}</div></fieldset>
      <label>Current project status<select value={form.status} onChange={e=>update('status',e.target.value)}><option value="">Select status</option><option>Live</option><option>Beta / Testnet</option><option>In development</option><option>Research</option><option>Archived / discontinued</option></select></label>
      <label>Project description<textarea value={form.description} onChange={e=>update('description',e.target.value)} placeholder="What does the project do? Who is it for? What is currently available?" required maxLength={1500} rows={5}/></label>
      <label>Contact for follow-up (optional)<input value={form.contact} onChange={e=>update('contact',e.target.value)} placeholder="Public email or contact page" maxLength={200}/></label>
      {error&&<p className="submission-error">{error}</p>}
      <button className="scanner-submit" type="submit"><Send size={16}/> Prepare Lightchain submission</button>
    </form>
    {draft&&<div className="submission-draft"><div className="draft-heading"><CheckCircle2 size={20}/><b>Submission draft prepared</b></div><p>This prototype does not transmit or store submissions. Copy the draft and submit it through Lightchain's designated review channel.</p><pre>{draft}</pre><button className="scanner-submit" type="button" onClick={copy}><ClipboardCopy size={16}/>{copied?'Copied':'Copy submission'}</button></div>}
    <aside className="submission-policy"><ShieldCheck size={20}/><p><b>Lightchain approval is required</b><br/>Existing official Lightchain dApp Hub entries may be listed. New projects require explicit approval from both the Guide developer and Lightchain before publication. The Guide developer-authorized test fixtures are managed separately and cannot be self-submitted into the public directory.</p></aside>
  </section>;
}
