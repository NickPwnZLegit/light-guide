import React,{useEffect,useState,useRef} from 'react';
import {MessagesSquare,RefreshCw} from 'lucide-react';
import {connectGuide,pairingEnabled} from './guideWallet';
import {wordCount,validQuestion,fee} from '../data/questions';
import '../styles/questions.css';
import {signedReply} from './guideWallet';

async function api(project,body) {
  const response=await fetch('/api/questions?project='+encodeURIComponent(project),body?
    {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,project})}:{});
  const data=await response.json();
  if (!response.ok) throw Error(data.error || 'Discussion unavailable.');
  return data;
}
const stamp=t=>new Date(t).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
export default function AskDevs({project}) {
  const [board,setBoard]=useState(null);
  const [connection,setConnection]=useState(null);
  const [draft,setDraft]=useState('');
  const [responses,setResponses]=useState({});
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const [pending,setPending]=useState(null);
  const active=useRef(null);
  const count=wordCount(draft);
  const developer=connection && board?.owner?.toLowerCase()===connection.address.toLowerCase();
  const key=address=>'guide-pending:'+project+':'+address.toLowerCase();

  async function run(task) {
    setBusy(true); setNotice('');
    try { await task(); }
    catch(e) { setNotice(e.message || 'Request cancelled.'); }
    finally { setBusy(false); }
  }
  const refresh=()=>run(async()=>setBoard(await api(project)));
  useEffect(()=>{refresh()},[project]);
  useEffect(()=>{
    const sync=e=>{if(e.detail===project) refresh()};
    window.addEventListener('guide-replied',sync);
    return ()=>window.removeEventListener('guide-replied',sync);
  },[project]);
  function clear() {
    active.current=null; setConnection(null); setDraft(''); setResponses({}); setPending(null); setNotice('');
  }
  useEffect(()=>{
    const wallet=connection?.wallet;
    const events=['disconnect','chainChanged','accountsChanged'];
    events.forEach(event=>wallet?.on?.(event,clear));
    return ()=>events.forEach(event=>wallet?.removeListener?.(event,clear));
  },[connection]);
  async function connect(pair) {
    const next=await connectGuide(pair,board?.enabled);
    active.current=next;
    setConnection(next);
    const saved=JSON.parse(localStorage.getItem(key(next.address)) || 'null');
    if (saved) { setPending(saved); setDraft(saved.text); }
  }
  async function checkWallet() {
    const accounts=await connection.wallet.request({method:'eth_accounts'});
    if (active.current!==connection || accounts[0]?.toLowerCase()!==connection.address.toLowerCase()) {
      clear(); throw Error('Reconnect the selected wallet.');
    }
  }
  async function publish() {
    await checkWallet();
    const {wallet,address}=connection;
    let payment=pending;
    if (!payment) {
      if (!board.enabled || !validQuestion(draft)) return;
      if (Number(await wallet.request({method:'eth_chainId'}))!==9200)
        throw Error('Switch to Lightchain Mainnet and reconnect.');
      const {transaction,salt}=await api(project,{action:'prepare',text:draft,wallet:address});
      if (!confirm('Publish this question publicly? Send '+fee+' LCAI plus network gas to '+transaction.to+' on Lightchain Mainnet.')) return;
      await checkWallet();
      const txHash=await wallet.request({method:'eth_sendTransaction',params:[transaction]});
      payment={text:draft,salt,txHash,wallet:address,action:'submit'};
      localStorage.setItem(key(address),JSON.stringify(payment));
      if (active.current!==connection) return;
      setPending(payment);
    }
    await checkWallet();
    const result=await api(project,payment);
    localStorage.removeItem(key(address));
    setBoard(result); setPending(null); setDraft(''); setNotice('Question published.');
  }
  async function reply(id) {
    await checkWallet();
    const body=await signedReply(connection,project,id,responses[id]);
    await checkWallet();
    setBoard(await api(project,body));
    window.dispatchEvent(new CustomEvent('guide-replied',{detail:project}));
    setNotice('Developer reply published.');
  }
  return <section className="ask-devs" aria-label="Ask the Devs">
    <header><MessagesSquare size={18}/><h4>Ask the Devs</h4>
      <button aria-label="Refresh discussion" disabled={busy} onClick={refresh}><RefreshCw size={14}/></button>
    </header>
    <p>Public Q&amp;A · {fee} LCAI per question plus gas. Developer replies are free.</p>
    <textarea aria-label="Question for the developer" rows={3} maxLength={16000}
      placeholder={connection?'What would you like to know?':'Connect your wallet to write a question.'}
      disabled={!connection || busy || !!pending} value={draft} onChange={e=>setDraft(e.target.value)}/>
    <div className="qa-controls">
      <span className={count>250?'qa-limit':''} aria-live="polite">{count} / 250 words</span>
      {!connection ? <>
        <button disabled={busy} onClick={()=>run(()=>connect(false))}>Connect wallet</button>
        {pairingEnabled && <button disabled={busy} onClick={()=>run(()=>connect(true))}>WalletConnect</button>}
      </> : <button onClick={()=>{clear();if(connection.pair) connection.wallet.disconnect().catch(()=>{})}}>Disconnect {connection.address.slice(0,6)}…{connection.address.slice(-4)}</button>}
    </div>
    {connection && <button className="qa-send" disabled={busy || !board?.enabled || (!pending && !validQuestion(draft))}
      onClick={()=>run(publish)}>{pending?'Check payment · no new fee':'Post question · '+fee+' LCAI'}</button>}
    {!board?.enabled && <small>New questions are paused. No payment will be requested.</small>}
    {notice && <p role="status">{notice}</p>}
    {board && <section className="qa-list" aria-label="Public discussion">
      <b>{board.threads.length ? 'Public questions ('+board.threads.length+')':'No questions yet'}</b>
      {board.threads.map(row=><article key={row.id}>
        <small>Community question · {stamp(row.created)}</small>
        <p>{row.text}</p>
        {row.reply ? <section><b>Developer reply · {stamp(row.reply.created)}</b><p>{row.reply.text}</p></section> :
          developer ? <><textarea aria-label="Developer reply" rows={3} maxLength={16000} placeholder="Write a public answer…" value={responses[row.id]||''}
            onChange={e=>setResponses({...responses,[row.id]:e.target.value})}/>
            <button disabled={busy || !responses[row.id]?.trim()} onClick={()=>run(()=>reply(row.id))}>Sign &amp; reply · Free</button></> :
          <small>Awaiting developer reply</small>}
      </article>)}
    </section>}
    <small>Lightchain Intelligence can cite developer replies. Keep personal information private.</small>
  </section>;
}
