import ReplyComposer from './ReplyComposer';
import TeachIntelligence from './TeachIntelligence';
import {BadgeStrip,useBadges} from './Badges';
import React,{useEffect,useState,useRef} from 'react';
import {MessagesSquare,RefreshCw} from 'lucide-react';
import {useWallet} from './WalletContext';
import {wordCount,validQuestion,fee,filterThreads} from '../data/questions';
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
  const {sync}=useBadges();
  const [invite,setInvite]=useState(null)
  async function copyInvite(){
    const url=new URL('#project/'+encodeURIComponent(project)+'/qa',location.href).href
    const message='Join your project’s public Q&A on Light Guide. Share a question with your community or reply as a verified team member. You decide whether Lightchain Intelligence can cite your answer. '+url
    try{await navigator.clipboard.writeText(message);setInvite({copied:true})}
    catch{setInvite({message})}
  }
  const [shareBadges,setShareBadges]=useState(false),[sharePassport,setSharePassport]=useState(false);
  const [board,setBoard]=useState(null);
  const [search,setSearch]=useState(''),[filter,setFilter]=useState('all');
  const [compose,setCompose]=useState(true),[answering,setAnswering]=useState(null),[learning,setLearning]=useState({});
  const {connection,openWallet,disconnect,session,setSession,freeSession,setFreeSession}=useWallet();
  const canAsk=board?.communityPosting===true&&!board.enabled;
  const admin=!!session && connection?.address===session.address;
  const requestId=useRef(null);
  const composer=useRef(null);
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
    catch(e) { if(e.expired){if(admin)setSession(null);else setFreeSession(null)}setNotice(e.message || 'Request cancelled.'); }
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
    active.current=connection;setShareBadges(false);setSharePassport(false);setAnswering(null);setLearning({});setDraft('');setResponses({});setPending(null);setNotice('');
    if(connection)try{
      const saved=JSON.parse(localStorage.getItem(key(connection.address))||'null');
      if(saved){setPending(saved);setDraft(saved.text);setCompose(true)}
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
    if((admin||canAsk) && !pending){
      if(!validQuestion(draft))return;
      requestId.current??=crypto.randomUUID();
      const auth=admin?session:freeSession?.address===address?freeSession:await signIn(connection,'free');
      await checkWallet();
      if(!admin)setFreeSession(auth);
      const result=await api(project,{action:admin?'admin-post':'community-post',publish:true,requestId:requestId.current,text:draft,shareBadges,sharePassport},auth.token);
      if(active.current!==connection)return;
      requestId.current=null;
      setBoard(result);setDraft('');setCompose(false);setFilter('all');setSearch('');setNotice('Public question published. No fee charged.');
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
    setBoard(result); setPending(null); setDraft('');setCompose(false);setFilter('all');setSearch(''); setNotice('Question published.');
  }
  async function reply(id) {
    await checkWallet();
    const learn=learning[id]===true;
    const body=developer?await signedReply(connection,project,id,responses[id],learn):
      {action:'admin-reply',id,text:responses[id],learn};
    await checkWallet();
    setBoard(await api(project,body,developer?undefined:session.token));
    setAnswering(null);setResponses(old=>({...old,[id]:''}));setLearning(old=>({...old,[id]:false}));
    window.dispatchEvent(new CustomEvent('guide-replied',{detail:project}));
    setNotice('Answer published.'+(learn?' Available to Intelligence.':' Not included in Intelligence learning.'));
  }
  const threads=board?.threads||[], answered=threads.filter(row=>row.reply).length;
  const target=location.hash.split('/')[3]
  const visible=filterThreads(threads,search,filter)
  const selected=visible.find(t=>t.id===target)
  if(selected)visible.unshift(...visible.splice(visible.indexOf(selected),1))
  useEffect(()=>{
    if(selected)document.getElementById('thread-'+selected.id)?.scrollIntoView({block:'center'})
  },[selected?.id])
  return <section className="ask-devs" aria-label="Ask the Devs">
    <header className="qa-header"><MessagesSquare size={20}/><h4>Ask the Devs</h4>
      <button type="button" aria-label="Refresh discussion" disabled={busy} onClick={refresh}><RefreshCw size={16}/></button>
    </header>
    <p>Verified developers and administrators can reply for free.</p>
    <details className="guide-sources">
      <summary>Invite the project team</summary>
      <p>Invite the team to answer questions and choose which replies Lightchain Intelligence can cite.</p>
      <button type="button" className="secondary-link" onClick={copyInvite}>Copy invitation</button>
      {invite?.copied&&<small role="status"> Invitation copied. Nothing was sent.</small>}
      {invite?.message&&<textarea aria-label="Project invitation" rows={5} readOnly value={invite.message} onFocus={e=>e.target.select()}/>}
    </details>
    {admin&&<span className="qa-chip qa-answered">Verified administrator</span>}
    <div className="qa-toolbar">
      <button className="qa-primary" aria-expanded={compose} onClick={()=>{setCompose(v=>!v);if(!compose)requestAnimationFrame(()=>composer.current?.scrollIntoView({block:"nearest"}))}}>{compose?'Close question form':'+ Ask a question'}</button>
      <button onClick={openWallet}>{connection?connection.address.slice(0,6)+'…'+connection.address.slice(-4):'Connect wallet'}</button>
      {connection&&!admin&&<button disabled={busy} onClick={()=>run(async()=>{const auth=await signIn(connection);await checkWallet();setSession(auth)})}>Sign in as admin</button>}
    </div>
    {compose&&<section className="qa-compose" ref={composer} aria-label="Submit a question">
      <h5>New public question</h5>
      <small>{admin?'Verified admin · No question fee.':canAsk?'Free with wallet verification · 5 per project per 24 hours. Questions stay public. Leave out private details.':board?.enabled?fee+' LCAI per question plus gas.':'Paid questions are paused. No payment will be requested.'}</small>
      <label className="qa-field">Your question<textarea rows={3} maxLength={canAsk&&!admin?4000:16000}
        placeholder={connection?'What would you like to know?':'Connect your wallet to write a question.'}
        disabled={!connection || busy || !!pending} value={draft} onChange={e=>{requestId.current=null;setDraft(e.target.value)}}/></label>
      {connection&&<label><input type="checkbox" checked={shareBadges} onChange={e=>setShareBadges(e.target.checked)}/> Share earned badges</label>}{admin&&<label><input type="checkbox" checked={sharePassport} onChange={e=>setSharePassport(e.target.checked)}/> Link my public passport</label>}
      <div className="qa-controls"><span className={count>250?'qa-limit':''} aria-live="polite">{count} / 250 words</span></div>
      {connection && (admin || canAsk || pending || board?.enabled) && <button className="qa-send" disabled={busy || !board || (!admin&&!canAsk&&!pending&&!board.enabled) || (!pending&&!validQuestion(draft))}
        onClick={()=>run(publish)}>{pending?'Check payment · no new fee':admin||canAsk?'Post public question · Free':'Post question · '+fee+' LCAI'}</button>}
      <a href="#dev-answers">All project discussions →</a>
    </section>}
    {notice&&<p className="qa-notice" role="status">{notice}</p>}
    <section className="qa-discussion" aria-label="Public discussion">
      <div className="qa-discussion-heading"><h5>Public Q&amp;A</h5><small>{threads.length} questions · {answered} answered</small></div>
      <label className="qa-field"><span className="qa-sr-only">Search public questions and answers</span><input type="search" placeholder="Search questions & answers…" value={search} onChange={e=>setSearch(e.target.value)}/></label>
      <div className="qa-filters" aria-label="Filter questions">
        {[['all','All',threads.length],['answered','Answered',answered],['unanswered','Unanswered',threads.length-answered]].map(([id,title,n])=><button key={id} aria-pressed={filter===id} onClick={()=>setFilter(id)}>{title} <span>{n}</span></button>)}
      </div>
      {!board&&<p>{busy?'Loading discussion…':'Discussion unavailable. Refresh to try again.'}</p>}
      {board&&!visible.length&&<p>{threads.length?'No matching questions. Try another search or filter.':'No questions yet. Start the discussion above.'}</p>}
      <div className="qa-threads">
      {visible.map(row=><article className="qa-thread" id={'thread-'+row.id} key={row.id}>
        <div className="qa-thread-meta"><span className={'qa-chip '+(row.reply?'qa-answered':'qa-waiting')}>{row.reply?'Answered':'Awaiting answer'}</span><small>{row.adminPost?'Admin question':'Community question'} · {stamp(row.created)}</small></div>
        <BadgeStrip badges={row.badges}/>{row.passport&&<a href={'#passport/'+row.passport}>Achievement passport →</a>}<h6>{row.text}</h6>
        {row.reply?<section className="qa-answer"><div className="qa-thread-meta"><strong>{row.reply.role==='administrator'?'Administrator':'Developer'} answer</strong><small>{stamp(row.reply.created)}</small></div>
          <p>{row.reply.text}</p><span className={'qa-chip '+(row.reply.learn===false?'qa-waiting':'qa-answered')}>{row.reply.learn===false?'Public Q&A only':'Intelligence source'}</span></section>:
          (developer||admin)&&<>{answering===row.id?<ReplyComposer label={developer?'Developer answer':'Administrator answer'} value={responses[row.id]||''} onChange={text=>setResponses(old=>({...old,[row.id]:text}))}
            learn={learning[row.id]===true} onLearn={value=>setLearning(old=>({...old,[row.id]:value}))} busy={busy} onSubmit={()=>run(()=>reply(row.id))} onCancel={()=>setAnswering(null)} admin={!developer}/>:
            <button className="qa-primary" disabled={busy} onClick={()=>setAnswering(row.id)}>Write an answer</button>}</>}
      </article>)}
      </div>
    </section>
    {admin&&<details className="qa-knowledge-panel"><summary>Manage Intelligence knowledge</summary><TeachIntelligence key={project+session.address} project={project} session={session} onExpired={()=>setSession(null)}/></details>}
    <small>Only share information intended for public use.</small>
  </section>;
}
