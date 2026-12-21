import Rewards from './Rewards';
import React,{useEffect,useRef,useState} from 'react';
import {Bell,RefreshCw} from 'lucide-react';
import {signedReply} from './guideWallet';
import '../styles/questions.css';

async function request(body) {
  const response=await fetch('/api/questions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const result=await response.json();
  if (!response.ok) throw Error(result.error || 'Discussion unavailable.');
  return result;
}

export default function DevInbox({connection,onCount}) {
  const [board,setBoard]=useState(null), [open,setOpen]=useState(false);
  const [drafts,setDrafts]=useState({}),[busy,setBusy]=useState(false);
  const [error,setError]=useState(''),[notice,setNotice]=useState('');
  const revision=useRef(0), mounted=useRef(false);
  const {wallet,address}=connection;
  async function refresh() {
    const id=++revision.current;
    try {
      const result=await request({action:'inbox',wallet:address});
      if (id!==revision.current) return;
      onCount(result.items.length);setBoard(result); setError('');
    } catch {
      if (id===revision.current) setError('Could not refresh questions. Try again.');
    }
  }
  useEffect(()=>{
    mounted.current=true;
    refresh();
    const visible=()=>{if(!document.hidden) refresh()};
    document.addEventListener('visibilitychange',visible);
    window.addEventListener('guide-replied',refresh);
    window.addEventListener('guide-question-posted',refresh);
    return ()=>{
      mounted.current=false; revision.current++;
      document.removeEventListener('visibilitychange',visible);
      window.removeEventListener('guide-replied',refresh);
      window.removeEventListener('guide-question-posted',refresh);
    };
  },[address]);
  useEffect(()=>{
    if (!board?.assigned) return;
    const timer=setInterval(()=>{if(!document.hidden) refresh()},60000);
    return ()=>clearInterval(timer);
  },[board?.assigned,address]);
  async function reply(row) {
    setBusy(true); setNotice('');
    try {
      const body=await signedReply(connection,row.project,row.id,drafts[row.id]);
      const [current]=await wallet.request({method:'eth_accounts'});
      if (!mounted.current || current?.toLowerCase()!==address.toLowerCase()) throw Error('Reconnect the assigned wallet.');
      await request(body);
      setBoard(prev=>({...prev,items:prev.items.filter(item=>item.id!==row.id)}));
      setDrafts(prev=>({...prev,[row.id]:''}));
      setNotice('Reply published on '+row.name+'.');
      window.dispatchEvent(new CustomEvent('guide-replied',{detail:row.project}));
    } catch(e) {setNotice(e.message || 'Reply cancelled.');}
    finally {setBusy(false);}
  }
  if (!board?.assigned && !error) return null;
  const rows=board?.items||[];
  return <section className="ask-devs dev-inbox" aria-label="Developer inbox">
    <header>
      <button aria-expanded={open} onClick={()=>setOpen(!open)}><Bell size={16}/> Ask the Devs
        <span aria-live="polite">{board ? rows.length+' unanswered':'Unavailable'}</span></button>
      <button aria-label="Refresh developer inbox" onClick={refresh}><RefreshCw size={15}/></button>
    </header>
    {error && <small role="alert">{error}</small>}
    {notice && <p role="status">{notice}</p>}
    {open && board?.assigned && <section className="qa-list">
      <small>Assigned projects · Checks every minute while visible. Replies are public and free.</small>
      {!rows.length && <b>All caught up</b>}
      {rows.map(row=><article key={row.id}>
        <b>{row.name}</b><small>{new Date(row.created).toLocaleString()}</small>
        <p>{row.text}</p>
        <textarea aria-label={'Reply to '+row.name} placeholder="Write a public reply…" rows={3}
          disabled={busy} value={drafts[row.id]||''} maxLength={16000}
          onChange={e=>setDrafts({...drafts,[row.id]:e.target.value})}/>
        <button disabled={busy || !drafts[row.id]?.trim()} onClick={()=>reply(row)}>Sign &amp; reply · Free</button>
      </article>)}
    </section>}
    {board?.rewards?.length>0 && <Rewards pools={board.rewards}/>}
  </section>;
}
