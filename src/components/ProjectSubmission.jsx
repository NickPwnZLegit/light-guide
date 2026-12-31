import {DemoForm} from './DemoDesk'
import React, { useEffect,useState } from 'react';
import { upload } from '@vercel/blob/client';
import { CheckCircle2, Send, ShieldCheck, FileUp, UploadCloud, X, Clock3 } from 'lucide-react';

const MAX_FILES = 5;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED = new Set(['image/jpeg','image/png','image/webp','application/pdf','text/plain']);
const freshId = () => globalThis.crypto?.randomUUID?.() || 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return (c==='x'?r:(r&3|8)).toString(16);});

export default function ProjectSubmission({categories}) {
  const [form,setForm]=useState({name:'',url:'',description:'',contact:'',status:'',categories:[],network:'mainnet',chainId:'9200',contract:'',transaction:'',docs:'',repository:''});
  const [demo,setDemo]=useState(false)
  const [open,setOpen]=useState(null);
  useEffect(()=>{
    try {
      const draft=JSON.parse(sessionStorage.getItem('arena-application'))
      sessionStorage.removeItem('arena-application')
      if(typeof draft?.name==='string'&&typeof draft.description==='string')
        setForm(old=>({...old,name:draft.name.slice(0,100),description:draft.description.slice(0,1500)}))
    } catch {}
    fetch('/api/submissions?status=intake').then(r=>r.ok?r.json():{}).then(data=>{setDemo(data.demo===true);setOpen(data.open===true)}).catch(()=>setOpen(false));
  },[]);
  const [files,setFiles]=useState([]);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [success,setSuccess]=useState(null);
  const update=(key,value)=>setForm(current=>({...current,[key]:value}));
  const toggleCategory=id=>setForm(current=>({...current,categories:current.categories.includes(id)?current.categories.filter(x=>x!==id):[...current.categories,id]}));
  function addFiles(incoming) {
    setError('');
    const next=[...files];
    for(const file of Array.from(incoming||[])) {
      if(next.length>=MAX_FILES){setError('A maximum of five supporting files is allowed.');break;}
      if(!ALLOWED.has(file.type)){setError('Only JPG, PNG, WebP, PDF, and TXT files are accepted.');continue;}
      if(file.size<1||file.size>MAX_FILE_SIZE){setError('Each file must be 10 MB or smaller.');continue;}
      if(next.some(item=>item.file.name===file.name&&item.file.size===file.size)){continue;}
      next.push({id:freshId(),file});
    }
    setFiles(next);
  }
  async function submit(event) {
    event.preventDefault();if(!open)return;setError('');setSuccess(null);setBusy(true);
    try {
      if(form.categories.length>8) throw Error('Choose up to eight categories.');
      if(!form.categories.length) throw new Error('Select at least one project category.');
      if(!/^0x[a-fA-F0-9]{40}$/.test(form.contract.trim())) throw new Error('Enter a valid 20-byte EVM contract address.');
      if(!/^0x[a-fA-F0-9]{64}$/.test(form.transaction.trim())) throw new Error('Enter a valid 32-byte transaction hash.');
      const expected=form.network==='mainnet'?'9200':'8200';
      if(form.chainId!==expected) throw new Error('The chain ID must match the selected Lightchain network.');
      const id=freshId();
      const uploaded=[];
      for(const item of files) {
        const {file}=item;
        const result=await upload('submissions/'+id+'/files/'+item.id,file,{
          access:'private',
          handleUploadUrl:'/api/submission-upload',
          clientPayload:JSON.stringify({submissionId:id,contentType:file.type,size:file.size}),
          contentType:file.type,
          onUploadProgress:()=>{}
        });
        uploaded.push({pathname:result.pathname,name:file.name,contentType:file.type,size:file.size});
      }
      const response=await fetch('/api/submissions',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...form,id,files:uploaded})});
      const result=await response.json();
      if(!response.ok) throw new Error(result.error||'Submission could not be saved.');
      setSuccess(result);setFiles([]);
    } catch(e) { setError(e.message||'Unable to submit the project. Please try again.'); }
    finally { setBusy(false); }
  }
  if(demo)return <DemoForm/>
  return <section className="submission-page" id="submit-project">
    <a className="secondary-link" href="#arena">Build a starter in App Arena →</a><div className="submission-heading"><span className="eyebrow">LIGHTCHAIN BUILDER PORTAL</span><h1>Submit your <em>project.</em></h1><p>For developers building on Lightchain. Provide verifiable on-chain evidence so reviewers can confirm ecosystem membership before a project is considered.</p></div>
    {!open && <p role="status" className="submission-policy">{open===null?'Checking intake…':'Submissions are paused. You can review the requirements below. No files will be uploaded.'}</p>}
    {success ? <div className="submission-success"><CheckCircle2 size={28}/><h2>Submission received</h2><p>Your project has been securely saved to the private review queue. It is <b>pending</b>, not approved or published.</p><div className="submission-reference">Reference: <code>{success.id}</code></div><button className="scanner-submit" type="button" onClick={()=>{setSuccess(null);setForm({name:'',url:'',description:'',contact:'',status:'',categories:[],network:'mainnet',chainId:'9200',contract:'',transaction:'',docs:'',repository:''});}}>Submit another project</button></div> :
    <form className="submission-form" onSubmit={submit}><fieldset disabled={!open || busy} style={{display:"contents"}}>
      <div className="network-status"><b><ShieldCheck size={17}/> Lightchain-only eligibility</b><span>Mainnet chain ID 9200 · Testnet chain ID 8200. Projects belonging only to other chains are not eligible.</span></div>
      <label>Project name<input value={form.name} onChange={e=>update('name',e.target.value)} placeholder="Project or application name" required maxLength={100}/></label>
      <label>Official website<input type="url" value={form.url} onChange={e=>update('url',e.target.value)} placeholder="https://example.org" required maxLength={300}/></label>
      <fieldset><legend>Choose up to eight relevant categories</legend><div className="submission-categories">{categories.map(c=><label className="submission-check" key={c.id}><input type="checkbox" checked={form.categories.includes(c.id)} onChange={()=>toggleCategory(c.id)}/><span>{c.name}</span></label>)}</div></fieldset>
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
      <div className="submission-upload"><label className="submission-upload-label"><FileUp size={18}/><span><b>Supporting files</b><small>Up to five files, 10 MB each. JPG, PNG, WebP, PDF, TXT.</small></span><input type="file" accept=".jpg,.jpeg,.png,.webp,.pdf,.txt" multiple onChange={e=>addFiles(e.target.files)}/></label>
        {files.map(item=><div className="submission-file" key={item.id}><span>{item.file.name} · {(item.file.size/1024/1024).toFixed(2)} MB</span><button type="button" onClick={()=>setFiles(current=>current.filter(f=>f.id!==item.id))} aria-label="Remove file"><X size={15}/></button></div>)}
      </div>
      {error&&<p className="submission-error">{error}</p>}
      <button className="scanner-submit" type="submit" disabled={busy}>{busy?<><Clock3 size={16}/> Uploading and submitting…</>:<><UploadCloud size={16}/> Submit for review</>}</button>
    </fieldset></form>}
    <aside className="submission-policy"><ShieldCheck size={20}/><p><b>Two approvals required</b><br/>A project must demonstrably belong to the Lightchain ecosystem and receive explicit approval from both the Guide developer and Lightchain. Official dApp Hub listings can be included as hub-sourced entries. A form submission never automatically publishes a project.</p></aside>
  </section>;
}
