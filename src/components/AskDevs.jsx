import TeachIntelligence from './TeachIntelligence';
import {BadgeStrip,useBadges} from './Badges';
import React,{useEffect,useState,useRef} from 'react';
import {MessagesSquare,RefreshCw} from 'lucide-react';
import {useWallet} from './WalletContext';
import {wordCount,validQuestion,fee} from '../data/questions';
import '../styles/questions.css';
import {signedReply,signIn} from './guideWallet';

async function api(project,body,token) {
  const response=await fetch('/api/questions?project='+encodeURIComponent(project),body?
    {method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify({...body,project})}:{});
  const data=await response.json();
  if (response.status===403 && token) throw Object.assign(Error(data.error),{expired:true});
  if (!response.ok) throw Error(data.error || 'Discussion unavailable.');
  return data;
}
const stamp=t=>new Date(t).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
export default function AskDevs({project}) {
  const {sync,enabled:shareBadges}=useBadges();
  const [board,setBoard]=useState(null);
  const [teachQuestion,setTeachQuestion]=useState('');
  const {connection,openWallet,disconnect,session,setSession}=useWallet();
  const admin=!!session && connection?.address===session.address;
  const requestId=useRef(null);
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
    catch(e) { if(e.expired)setSession(null);setNotice(e.message || 'Request cancelled.'); }
    finally { setBusy(false); }
  }
  const refresh=()=>run(async()=>setBoard(await api(project)));
  useEffect(()=>{refresh()},[project]);
  useEffect(()=>{
    const sync=e=>{if(e.detail===project) refresh()};
    window.addEventListener('guide-replied',sync);
    return ()=>window.removeEventListener('guide-replied',sync);
  },[project]);
  useEffect(()=>{
    active.current=connection;setTeachQuestion('');setDraft('');setResponses({});setPending(null);setNotice('');
    if(connection)try{
      const saved=JSON.parse(localStorage.getItem(key(connection.address))||'null');
      if(saved){setPending(saved);setDraft(saved.text)}
    }catch{}
    return ()=>{active.current=null};
  },[connection,project]);
  async function checkWallet() {
    const accounts=await connection.wallet.request({method:'eth_accounts'});
    if (active.current!==connection || accounts[0]?.toLowerCase()!==connection.address.toLowerCase()) {
      disconnect(); throw Error('Reconnect the selected wallet.');
    }
  }
  async function publish() {
    await checkWallet();
    const {wallet,address}=connection;
    if(admin && !pending){
      if(!validQuestion(draft))return;
      requestId.current??=crypto.randomUUID();
      const result=await api(project,{action:'admin-post',requestId:requestId.current,text:draft,shareBadges},session.token);
      if(active.current!==connection)return;
      requestId.current=null;
      setBoard(result);setDraft('');setNotice('Admin question published. No fee charged.');
      sync();
      window.dispatchEvent(new Event('guide-question-posted'));
      return;
    }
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
    const result=await api(project,{...payment,shareBadges});
    sync();
    window.dispatchEvent(new Event('guide-question-posted'));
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
    <p>Public Q&amp;A · {admin?'Verified admin · No question fee.':fee+' LCAI per question plus gas.'} Developer replies are free.</p>
    <textarea aria-label="Question for the developer" rows={3} maxLength={16000}
      placeholder={connection?'What would you like to know?':'Connect your wallet to write a question.'}
      disabled={!connection || busy || !!pending} value={draft} onChange={e=>{requestId.current=null;setDraft(e.target.value)}}/>
    <div className="qa-controls">
      <span className={count>250?'qa-limit':''} aria-live="polite">{count} / 250 words</span>
      <button disabled={busy} onClick={openWallet}>{connection?connection.address.slice(0,6)+'…'+connection.address.slice(-4):'Connect wallet'}</button>
    </div>
    {connection && !admin && <button disabled={busy} onClick={()=>run(async()=>{
      const auth=await signIn(connection);
      await checkWallet();
      setSession(auth);
    })}>Sign in as admin</button>}
    {connection && (admin || pending || board?.enabled) && <button className="qa-send" disabled={busy || !board || (!admin && !board.enabled) || (!pending && !validQuestion(draft))}
      onClick={()=>run(publish)}>{pending?'Check payment · no new fee':admin?'Post public question · Free':'Post question · '+fee+' LCAI'}</button>}
    {!admin && !board?.enabled && <small>Paid questions are paused. No payment will be requested.</small>}
    {notice && <p role="status">{notice}</p>}
    {board && <section className="qa-list" aria-label="Public discussion">
      <b>{board.threads.length ? 'Public questions ('+board.threads.length+')':'No questions yet'}</b>
      {board.threads.map(row=><article key={row.id}>
        <small>{row.adminPost?'Admin question':'Community question'} · {stamp(row.created)}</small>
        <BadgeStrip badges={row.badges}/><p>{row.text}</p>
        {admin && <button type="button" onClick={()=>setTeachQuestion(row.text)}>Teach Intelligence an answer</button>}
        {row.reply ? <section><b>Developer reply · {stamp(row.reply.created)}</b><p>{row.reply.text}</p></section> :
          developer ? <><textarea aria-label="Developer reply" rows={3} maxLength={16000} placeholder="Write a public answer…" value={responses[row.id]||''}
            onChange={e=>setResponses({...responses,[row.id]:e.target.value})}/>
            <button disabled={busy || !responses[row.id]?.trim()} onClick={()=>run(()=>reply(row.id))}>Sign &amp; reply · Free</button></> :
          <small>Awaiting developer reply</small>}
      </article>)}
    </section>}
    {admin && <TeachIntelligence key={project+session.address} project={project} session={session} question={teachQuestion} onExpired={()=>setSession(null)}/>}
    <small>Lightchain Intelligence can cite developer and administrator answers. Keep personal information private.</small>
  </section>;
}

