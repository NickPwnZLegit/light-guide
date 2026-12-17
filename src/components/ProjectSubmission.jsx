import React, { useState } from 'react';
import { ClipboardCopy, CheckCircle2, Send, ShieldCheck, FileUp } from 'lucide-react';

export default function ProjectSubmission({categories}) {
  const [form,setForm]=useState({name:'',url:'',description:'',contact:'',status:'',categories:[],network:'mainnet',chainId:'9200',contract:'',transaction:'',docs:'',repository:''});
  const [draft,setDraft]=useState('');
  const [copied,setCopied]=useState(false);
  const [error,setError]=useState('');
  const update=(key,value)=>setForm(current=>({...current,[key]:value}));
  const toggleCategory=id=>setForm(current=>({...current,categories:current.categories.includes(id)?current.categories.filter(x=>x!==id):[...current.categories,id]}));
  function prepare(event){
    event.preventDefault();setError('');setCopied(false);
    if(!form.name.trim()||!form.url.trim()||!form.description.trim()||!form.categories.length||!form.contract.trim()||!form.transaction.trim()){
      setError('Provide the project details, categories, Lightchain contract address, and a transaction hash proving deployment or use on Lightchain.');return;
    }
    try {const parsed=new URL(form.url);if(parsed.protocol!=='https:')throw new Error();}catch{setError('Enter a valid official HTTPS website URL.');return;}
    const address=/^0x[a-fA-F0-9]{40}$/.test(form.contract.trim());
    const tx=/^0x[a-fA-F0-9]{64}$/.test(form.transaction.trim());
    if(!address||!tx){setError('Enter a valid 20-byte EVM contract address and 32-byte transaction hash.');return;}
    const expected=form.network==='mainnet'?'9200':'8200';
    if(form.chainId!==expected){setError('The chain ID must match the selected Lightchain network.');return;}
    const text=[
      'LIGHT OF HOPE GUIDE · LIGHTCHAIN PROJECT SUBMISSION',
      'Review status: PENDING · NOT APPROVED · NOT PUBLISHED',
      'Ecosystem: Lightchain',
      'Network: '+(form.network==='mainnet'?'Lightchain Mainnet':'Lightchain Testnet')+' · Chain ID '+form.chainId,
      '',
      'Project: '+form.name.trim(),'Official website: '+form.url.trim(),
      'Categories: '+form.categories.map(id=>categories.find(c=>c.id===id)?.name||id).join(', '),
      'Current status: '+(form.status||'Not specified'),'Description: '+form.description.trim(),
      'Contract address: '+form.contract.trim(),'Deployment / interaction transaction: '+form.transaction.trim(),
      'Documentation: '+(form.docs.trim()||'Not provided'),'Source repository: '+(form.repository.trim()||'Not provided'),
      'Contact: '+(form.contact.trim()||'Not provided'),'',
      'Approval requirement: Evidence must be independently verified. Publication requires explicit approval from both the Guide developer and Lightchain. Submission is not approval, verification, endorsement, or publication.'
    ].join('\n');
    setDraft(text);
  }
  async function copy(){try{await navigator.clipboard.writeText(draft);setCopied(true);}catch{setCopied(false);}}
  return <section className="submission-page">
    <div className="submission-heading"><span className="eyebrow">LIGHTCHAIN BUILDER PORTAL</span><h1>Submit your <em>project.</em></h1><p>For developers building on Lightchain. Provide verifiable on-chain evidence so reviewers can confirm ecosystem membership before a project is considered.</p></div>
    <form className="submission-form" onSubmit={prepare}>
      <div className="network-status"><b><ShieldCheck size={17}/> Lightchain-only eligibility</b><span>Mainnet chain ID 9200 · Testnet chain ID 8200. Other chains are not eligible.</span></div>
      <label>Project name<input value={form.name} onChange={e=>update('name',e.target.value)} placeholder="Project or application name" required maxLength={100}/></label>
      <label>Official website<input type="url" value={form.url} onChange={e=>update('url',e.target.value)} placeholder="https://example.org" required maxLength={300}/></label>
      <fieldset><legend>Choose all relevant categories</legend><div className="submission-categories">{categories.map(c=><label className="submission-check" key={c.id}><input type="checkbox" checked={form.categories.includes(c.id)} onChange={()=>toggleCategory(c.id)}/><span>{c.name}</span></label>)}</div></fieldset>
      <label>Project status<select value={form.status} onChange={e=>update('status',e.target.value)}><option value="">Select status</option><option>Live</option><option>Beta / Testnet</option><option>In development</option><option>Research</option></select></label>
      <label>Project description<textarea value={form.description} onChange={e=>update('description',e.target.value)} placeholder="What does the project do? How does it use Lightchain?" required maxLength={1500} rows={5}/></label>
      <div className="submission-evidence"><b>Lightchain integration evidence</b><p>Required for every new project. A reviewer will independently verify these details on the selected Lightchain explorer.</p></div>
      <label>Lightchain network<select value={form.network} onChange={e=>{update('network',e.target.value);update('chainId',e.target.value==='mainnet'?'9200':'8200');}}><option value="mainnet">Lightchain Mainnet</option><option value="testnet">Lightchain Testnet</option></select></label>
      <label>Chain ID<input value={form.chainId} onChange={e=>update('chainId',e.target.value)} inputMode="numeric" required/></label>
      <label>Deployed contract address<input value={form.contract} onChange={e=>update('contract',e.target.value)} placeholder="0x…" required maxLength={42}/></label>
      <label>Deployment or interaction transaction hash<input value={form.transaction} onChange={e=>update('transaction',e.target.value)} placeholder="0x…" required maxLength={66}/></label>
      <label>Documentation URL (optional)<input type="url" value={form.docs} onChange={e=>update('docs',e.target.value)} placeholder="https://docs.example.org"/></label>
      <label>Source repository URL (optional)<input type="url" value={form.repository} onChange={e=>update('repository',e.target.value)} placeholder="https://github.com/organization/project"/></label>
      <label>Public contact for follow-up<input value={form.contact} onChange={e=>update('contact',e.target.value)} placeholder="Public email or contact page" maxLength={200}/></label>
      <div className="submission-upload-note"><FileUp size={18}/><span>Logo, screenshots, and supporting-file uploads will be enabled with the private review-storage connection. Do not include secrets, private keys, or personal identity documents.</span></div>
      {error&&<p className="submission-error">{error}</p>}
      <button className="scanner-submit" type="submit"><Send size={16}/> Prepare review package</button>
    </form>
    {draft&&<div className="submission-draft"><div className="draft-heading"><CheckCircle2 size={20}/><b>Review package prepared</b></div><p>This prototype prepares a review package locally. It has not been transmitted, stored, approved, or published. The next step is connecting the secure intake and reviewer queue.</p><pre>{draft}</pre><button className="scanner-submit" type="button" onClick={copy}><ClipboardCopy size={16}/>{copied?'Copied':'Copy review package'}</button></div>}
    <aside className="submission-policy"><ShieldCheck size={20}/><p><b>Two approvals required</b><br/>A project must demonstrably belong to the Lightchain ecosystem and receive explicit approval from both the Guide developer and Lightchain. Official dApp Hub listings can be included as hub-sourced entries. A form submission never automatically publishes a project.</p></aside>
  </section>;
}
