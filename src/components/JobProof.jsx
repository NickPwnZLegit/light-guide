import React from 'react';
import {ShieldCheck,ExternalLink} from 'lucide-react';

export default function JobProof({job}) {
  const [status,setStatus]=React.useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(JSON.stringify(job,null,2));
      setStatus('Record copied.');
    } catch {setStatus('Copy unavailable. Use the download button.')}
  }
  function download() {
    const url=URL.createObjectURL(new Blob([JSON.stringify(job,null,2)],{type:'application/json'}));
    const a=document.createElement('a');
    a.href=url; a.download='guide-inference.json'; a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <>
    {job.job_id ? <p style={{overflowWrap:'anywhere'}}>Mainnet job ID <code>{job.job_id}</code></p>
      : <p>The provider returned no job ID. This record is incomplete for review.</p>}
    <details className="proof-card">
    <summary><ShieldCheck size={16}/> Mainnet inference · {job.model}</summary>
    {job.displayedFallback&&<p>The job returned no usable cited answer. The displayed fallback comes from Light Guide.</p>}
    <p>Review the question before sharing this record.</p>
    <p>{job.input}</p>
    {job.tx_hash && <p><a href={'https://mainnet.lightscan.app/tx/'+job.tx_hash} target="_blank" rel="noreferrer">View transaction <ExternalLink size={13}/></a></p>}
    <button type="button" onClick={copy}>Copy record</button>
    <button type="button" onClick={download}>Download inference record</button>
    <span role="status">{status}</span>
  </details></>;
}
