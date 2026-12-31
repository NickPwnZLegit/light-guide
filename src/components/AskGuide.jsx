import SourceCheck from './SourceCheck'
import useChatDay from './useChatDay'
import {BadgePrompt,BadgeStrip,useBadges} from './Badges';
import JobProof from './JobProof';
import {useWallet} from './WalletContext';
import React, { useEffect, useRef, useState } from 'react';
import { signIn } from './guideWallet';
import { Evidence } from './Intelligence';
import { retrieve } from '../data/evidence';
import {reference} from '../data/context';
import { Bot, Send, RefreshCw } from 'lucide-react';

function useBudget(){
  const day=useChatDay()
  const {connection,session,freeSession}=useWallet()
  const [counts,setCounts]=useState(null)
  const [countError,setCountError]=useState(false)
  const address=connection?.address
  const token=[session,freeSession].find(a=>a?.address&&a.address.toLowerCase()===address?.toLowerCase())?.token
  const current=counts?.day===day&&counts.address===address?counts:null
  const enabled=current?.enabled
  const remaining=current?.remaining
  const unavailable=remaining===0||current?.wallet?.sponsored===0
  useEffect(()=>{
    let controller
    async function refresh(){
      controller?.abort()
      controller=new AbortController()
      const {signal}=controller
      try{
        const res=await fetch('/api/questions?sponsor=status',{signal,cache:'no-store',headers:token?{Authorization:'Bearer '+token}:{}})
        if(!res.ok)throw Error()
        const data=await res.json()
        if(signal.aborted)return
        setCounts({...data,address});setCountError(false)

      }catch{if(!signal.aborted){setCounts(null);setCountError(true)}}
    }
    refresh()
    window.addEventListener('focus',refresh)
    window.addEventListener('guide-budget',refresh)
    return ()=>{controller?.abort();window.removeEventListener('focus',refresh);window.removeEventListener('guide-budget',refresh)}
  },[address,day,token])
  return {current,countError,enabled,remaining,unavailable}
}

export function HomeChats({onOpen}){
  const budget=useBudget()
  const {connection,openWallet}=useWallet()
  return <section className="home-chats" aria-label="Ask Light Guide or Lightchain Intelligence">
    <div className="chat-pair">
      <Chat home budget={budget} onOpen={onOpen}/>
      <Chat home budget={budget} onOpen={onOpen} sponsor/>
    </div>
    <div className="chat-note">
      {!connection&&<button onClick={()=>openWallet()}>Connect wallet to ask</button>}
      {budget.countError&&<button onClick={()=>window.dispatchEvent(new Event('guide-budget'))}>Retry daily counts</button>}
      <span>Limits reset at midnight UTC. Check sources before relying on answers.</span>
    </div>
  </section>
}

export default function AskGuide(props) {
  const budget=useBudget()
  return <Chat {...props} budget={budget}/>
}

function Chat({project,onOpen,context,sponsor=false,home=false,budget}) {
  const {data:progress,sync}=useBadges();
  const [useAI,setUseAI] = useState(false);

  const day=useChatDay()
  const [models, setModels] = useState([]);
  const [model, setModel] = useState('');
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState(()=>{if(home)return '';try{const q=sessionStorage.getItem('guide-prompt')||'';sessionStorage.removeItem('guide-prompt');return q}catch{return ''}});
  useEffect(()=>{if(home&&sponsor)return;const suggest=e=>setDraft(old=>old||e.detail);window.addEventListener('guide-suggest',suggest);return ()=>window.removeEventListener('guide-suggest',suggest)},[]);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('locked');
  const [error, setError] = useState('');
  const previousAddress=useRef(null);
  const bottomRef = useRef(null);
  const {session,setSession,freeSession,setFreeSession,connection,openWallet}=useWallet();
  const [quota,setQuota] = useState(null);

  const {current,countError,enabled,remaining,unavailable}=budget
  const blocked=!useAI&&(sponsor?(!enabled||unavailable):current?.wallet?.free===0)
  const version=useRef(0);
  async function verifyCounts(){
    const v=version.current
    setLoading(true)
    try{
      const auth=await signIn(connection,'free')
      if(v===version.current){setFreeSession(auth);window.dispatchEvent(new Event('guide-budget'))}
    }catch(err){if(v===version.current)setError(err.message)}
    finally{if(v===version.current)setLoading(false)}
  }
  function disconnect(){setSession(null)}
  useEffect(()=>{
    version.current++;
    setQuota(null);setUseAI(false);setModels([]);setModel('');setStatus('locked');
    setLoading(false);setError('');setMessages([]);
    if(previousAddress.current && previousAddress.current!==connection?.address)setDraft('');
    previousAddress.current=connection?.address;
    if(!home&&session&&!sponsor)loadModels();
    return ()=>{version.current++};
  },[connection,session,day]);

  async function loadModels() {
    const currentVersion=version.current;
    setStatus('loading');
    setError('');
    try {
      const auth = session || await signIn(connection);
      if (version.current!==currentVersion) return;
      if(!session){setSession(auth);return;}
      const response = await fetch('/api/lightchain/models', { headers: { Authorization:'Bearer '+auth.token, Accept: 'application/json' } });
      const data = await response.json();
      if (version.current!==currentVersion) return;
      if (response.status===403 && session) { disconnect(); setError(data.error); return; }
      if (!response.ok) throw new Error(data.error || 'Model discovery is unavailable.');
      setQuota(data.quota);
      const available = Array.isArray(data.data) ? data.data : [];
      setModels(available); if(!available.length) setUseAI(false);
      setModel(current => available.some(item => item.id === current) ? current : (available[0]?.id || ''));
      setStatus(available.length ? 'ready' : 'empty');
    } catch (err) {
      setStatus('error'); setUseAI(false); setModel(''); setModels([]);
      setError(err.message || 'AI unavailable. Directory search still works.');
    }
  }


  useEffect(()=>{
    if(!messages.length)return;
    const panel=bottomRef.current?.parentElement;
    const last=panel?.querySelectorAll('.chat-message');
    const answer=last?.[last.length-1];
    if(!answer)return;
    panel.scrollTop+=answer.getBoundingClientRect().top-panel.getBoundingClientRect().top-12;
    if(panel.getBoundingClientRect().top<65 || panel.getBoundingClientRect().bottom>innerHeight)
      panel.scrollIntoView({block:'nearest'});
  },[messages,loading]);

  async function sendMessage(event) {
    event.preventDefault();
    const text = draft.trim() && (context?context+' — ':'')+draft.trim();
    if (!connection){openWallet();return;}
    if (blocked || !text || loading || (useAI && (!model || !session || status!=='ready' || (quota?.remaining===0 && quota.day===new Date().toISOString().slice(0,10))))) return;
    const currentVersion=version.current;
    const next = [...messages, { role: 'user', content: text }];
    setMessages(next);
    setDraft('');
    const {records:localRecords} = retrieve(text,project?.id);
    let records=localRecords, alternatives=[];
    const reply = (content,ai=false,developerSources=[],job=null,archived=false) => setMessages([...next,{role:'assistant',content,records,ai,developerSources,job,archived,alternatives}]);
    setError('');

    if (!useAI && !sponsor) {
      setLoading(true);
      try {
        const accounts=await connection.wallet.request({method:'eth_accounts'});
        if(accounts[0]?.toLowerCase()!==connection.address.toLowerCase())throw Error('Reconnect your selected wallet.');
        const auth=session || (freeSession?.address===connection.address?freeSession:null) || await signIn(connection,'free');
        if(currentVersion!==version.current)return;
        if(!session && auth!==freeSession)setFreeSession(auth);
        const response=await fetch('/api/questions',{method:'POST',headers:{Authorization:'Bearer '+auth.token,'Content-Type':'application/json'},
          body:JSON.stringify({action:'knowledge-search',permanent:true,publish:true,project:project?.id,text})});
        const data=await response.json();
        if(currentVersion!==version.current)return;

        if(response.status===403){setFreeSession(null);if(session)disconnect();}
        if(!response.ok)throw Error(data.error||'Free Guide unavailable. Try again.');
        records=data.records||[];alternatives=data.alternatives||[];
        if(records.length&&!data.unsupported)sync(text,records[0]?.id||project?.id);
        if(data.published)window.dispatchEvent(new Event('guide-public-answer'))
        else setError('Answer received but the public archive could not save it.')
        reply(data.answer,false,data.replies||[],null,data.published===true)
      }catch(err){
        if(currentVersion===version.current){setMessages(messages);setDraft(text);setError(err.message||'Connect and verify your wallet to continue.');}
      }finally{window.dispatchEvent(new Event('guide-budget'));if(currentVersion===version.current)setLoading(false);}
      return;
    }
    setLoading(true);
    try {
      const accounts=await connection.wallet.request({method:'eth_accounts'})
      if(accounts[0]?.toLowerCase()!==connection.address.toLowerCase())throw Error('Reconnect your selected wallet.')
      const auth=session || (freeSession?.address===connection.address?freeSession:null) || await signIn(connection,'free')
      if(currentVersion!==version.current)return
      if(!session)setFreeSession(auth)
      const response = await fetch('/api/lightchain/chat', {
        method: 'POST',
        headers: { Authorization:'Bearer '+auth.token, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ sponsored:sponsor,publish:sponsor,retentionHours:sponsor?24:undefined,model, projectId:project?.id, messages:[{role:'user',content:text}] }),
      });
      const data = await response.json();
      if (currentVersion!==version.current) return;
      if (response.status===403) { setFreeSession(null);disconnect(); setError(data.error); return; }

      if (!sponsor && data.quota) setQuota(data.quota);
      else if (response.headers.has('X-Guide-Remaining'))
        setQuota(q=>({...q,remaining:Number(response.headers.get('X-Guide-Remaining'))}));
      if (!response.ok) {
        const err = new Error(data.error || 'The Guide could not complete that request.');
        err.retryAfter = data.retryAfter;
        throw err;
      }
      if(data.published)window.dispatchEvent(new Event('guide-public-answer'))
      else if(sponsor)setError('The public archive could not save this answer.')
      records=data.records||[];alternatives=data.alternatives||[];
      if(!data.fallback && !data.unsupported && records.length && data.answer && !data.answer.startsWith('Unknown from'))sync(text,records[0]?.id||project?.id);
      if(sponsor&&data.quota?.accepted&&!data.lightchain){
        setError(previous=>[previous,'The provider returned no job ID. This answer cannot verify a live call.'].filter(Boolean).join(' '))
      }
      reply(data.answer,!data.fallback&&(!sponsor||!!data.quota?.accepted),data.developerSources,data.lightchain ? {...data.lightchain,input:text,project:project?.id||null,answer:data.fallback?null:data.answer,...(data.fallback?{displayedFallback:data.answer}:{}),sources:[...(data.sources||[]),...(data.developerSources||[]).map(r=>r.name+" · "+(r.role==="website"?"public website excerpt":(r.role||"developer")+" answer")+" "+r.date)],received:new Date().toISOString()} : null);
    } catch (err) {
      if (currentVersion!==version.current) return;
      reply("AI unavailable. No automatic retry. Check the message below.");
      setError(err.message || 'The request failed. Please try again.');
      if (err.retryAfter) setError(current => current + ' Retry after ' + err.retryAfter + ' seconds.');
    } finally {
      if(sponsor)window.dispatchEvent(new Event('guide-budget'))
      if (currentVersion===version.current) setLoading(false);
    }
  }

  const left=sponsor?current?.wallet?.sponsored:current?.wallet?.free
  const limit=sponsor?1:5
  const title=sponsor?'Lightchain Intelligence':'Free Light Guide'
  return <section id={home?(sponsor?'home-lightchain':'home-guide'):context!==undefined?"ask-context":"ask-guide"} className="ask-guide-section">
    {home?<header>
      <h2><a href={sponsor?'#chatbot':'#guide'}>{title} ↗</a></h2>
      <p>{sponsor?'Mainnet chatbot · Light Guide pays':'Directory chatbot · Published sources'}</p>
      <div className="chat-limit" aria-live="polite">
        <span>{sponsor&&enabled===false?'Paused':left==null?limit+' per wallet daily':left+' / '+limit+' left'}
        {sponsor&&enabled&&remaining!=null?' · '+remaining+' / 5 shared left':''}</span>
        {connection&&current&&!current.wallet&&<button disabled={loading} onClick={verifyCounts}>Verify counts</button>}
      </div>
    </header>:<>

    <div className="ask-guide-heading">
      <div><span className="eyebrow">LIGHTCHAIN INTELLIGENCE</span><h2>Ask <em>{sponsor?'Lightchain Intelligence':project ? 'about '+project.name : 'Light Guide'}</em></h2><p>Daily limits reset at midnight UTC. {sponsor?'Light Guide pays for Mainnet AI calls. Each dispatched call counts, even on timeout.':'Free directory questions use published sources.'}</p></div>
      <span className="ai-mark"><Bot size={25}/></span>
    </div>
    <nav className="guide-choice" aria-label="Question tools">
      <a className="secondary-link" href="#guide" aria-current={!sponsor?'page':undefined}>Free Light Guide</a>
      <a className="secondary-link" href="#chatbot" aria-current={sponsor?'page':undefined}>Sponsored chatbot</a>
      <a className="secondary-link" href={sponsor?'#chatbot-answers':'#answers'}>{sponsor?'Last 24 hours':'Free archive'} →</a>
    </nav>
    <div aria-live="polite"  style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(110px,100%),1fr))',gap:8,marginBlock:14}}>
      {[
        ['Directory · you',current?.wallet?.free,5],
        ['Sponsored · you',current?.wallet?.sponsored,1],
        ['Sponsored · all',remaining,5]
      ].map(([label,n,max],i)=><div key={label} style={{padding:'12px 8px',border:'1px solid #454966',borderRadius:14,background:'#171c34'}}>
        <small style={{color:'#e4e6fa'}}>{label}</small>
        <strong style={{display:'block',fontSize:19,color:i?'#ffe2a2':'#92edd8'}}>{i&&enabled===false?'Paused':(n??'—')+' / '+max}</strong>
        <small>{i&&enabled===false?'Sponsored':n==null?(countError?'Unavailable':!current?'Checking…':'Verify wallet'):'remaining'}</small>
      </div>)}
    </div>
    {countError&&<button onClick={()=>window.dispatchEvent(new Event('guide-budget'))}>Retry daily counts</button>}
    {connection&&current&&!current.wallet&&<div className="guide-choice"><button disabled={loading} onClick={verifyCounts}>Verify wallet to see your counts</button></div>}
    {enabled&&remaining===0&&<p>All five shared paid calls have been used today. Your free allowance is separate.</p>}
    </>}
    {context&&<p>Asking about {reference(context)?.name||context}</p>}<div className="ask-guide-panel">
      {!home&&<>
      <div className="guide-choice">
        <button onClick={openWallet}>{connection?'Wallet · '+connection.address.slice(-4):'Connect wallet'}</button>
        {!sponsor&&(session ? <>
          {quota && <span>{quota.remaining} of 5 admin tests left · resets 00:00 UTC</span>}
          <button onClick={disconnect}>Sign out of AI</button>
        </> : connection && <button disabled={loading || status==='loading'} onClick={loadModels}>Sign in as admin</button>)}
      </div>
      {quota?.topics?.length>0 && <div className="guide-choice">
        <b>Today’s Guide topics</b>
        {quota.topics.map(([name,count])=>{
          const entry=retrieve(name).records.find(r=>r.name===name);
          return entry ? <button key={name} onClick={()=>setDraft('Tell me about '+name)}>{name} · {count}</button> : <span key={name}>{name} · {count}</span>;
        })}
      </div>}
      {session && !sponsor && <div className="ask-guide-toolbar"><span className={status === 'ready' ? 'api-status online' : 'api-status'}><i/> {status === 'ready' ? 'AI models available' : status === 'loading' ? 'Checking API…' : status === 'empty' ? 'No models available' : 'Directory only'}</span>
        <div className="model-controls"><label htmlFor="guide-model">Model</label><select id="guide-model" value={model} onChange={e => setModel(e.target.value)} disabled={!models.length || loading}>{models.map(item => <option key={item.id} value={item.id}>{item.id}</option>)}</select><button type="button" className="icon-action" onClick={loadModels} disabled={loading || status==='loading'} aria-label="Refresh models"><RefreshCw size={15}/></button></div>
      </div>}
      <div className="guide-choice">
        {session && !sponsor && <label><input type="checkbox" checked={useAI} disabled={!model || loading} onChange={e=>setUseAI(e.target.checked)}/> Admin test · sends your question and public evidence to the Mainnet API and counts topics for Guide suggestions</label>}
        {(sponsor?['How does a bonding curve work on Filament Forge?','What is the difference between Lightchain Mainnet and Testnet?']:context?.startsWith('Light Finance')?['How does this work?','What fees apply?','What is locked?']:context?['Explain this lesson','What can I practice?']:project?['What does this project do?', 'What is planned?']:['What is the difference between Lightchain Mainnet and Testnet?','Gaming communities','How do I submit?','What is LightVault?','Explore the DEX scanner']).map(q=><button key={q} disabled={!connection} onClick={()=>setDraft(q)}>{q}</button>)}
      </div>
      {sponsor&&<p>Anyone with a verified wallet can ask one sponsored question per day. Five calls are shared across all wallets. No admin access is required. Look for the job ID below the answer and open Mainnet inference to download the record.</p>}
      <BadgePrompt open={()=>openWallet('badges')}/>
      </>}
      <div className="ask-guide-messages"  aria-live="polite">
        {messages.length === 0 && <div className="ask-guide-empty"><Bot size={30}/><b>{connection?'Your questions start here.':'Connect your wallet to ask questions.'}</b><span>{connection?'Sign a wallet message if prompted. No payment required.':'You can still browse the directory and public Q&A without connecting.'}</span>{!connection&&<button onClick={openWallet}>Connect wallet</button>}</div>}
        {messages.map((message, index) => <article key={index} className={message.role === 'user' ? 'chat-message user-message' : 'chat-message assistant-message'}><b>{message.role === 'user' ? 'You' : message.ai?'Lightchain Intelligence':message.job?.displayedFallback?'Light Guide':'Directory'}</b>{message.role==='user' && <BadgeStrip badges={progress?.badges}/>}<p>{message.content}</p>{message.alternatives?.length>0&&<section className="guide-alternatives"><strong>Other platforms to explore</strong>{message.alternatives.map(p=><button key={p.id} onClick={()=>onOpen(p)}><b>{p.name} →</b><span>{p.summary}</span><small>{p.status} · Check availability</small></button>)}</section>}{message.role==='assistant'&&<SourceCheck records={message.records} replies={message.developerSources}/>}{message.archived&&<a className="archive-confirm" href="#answers">Saved to Free Guide archive →</a>}{message.job && <JobProof job={message.job}/>}{message.records?.length>0 && <details className="guide-sources"><summary>View sources · {message.records.length+(message.developerSources?.length||0)}</summary><Evidence records={message.records} onOpen={onOpen} replies={message.developerSources}/></details>}{message.role==='assistant'&&<a className="lg-feedback" href="#learning" onClick={()=>{try{sessionStorage.setItem('guide-feedback',JSON.stringify({project:project?.id||message.records?.find(p=>p.id)?.id||''}))}catch{}}}>Review or improve this answer →</a>}</article>)}
        {loading && <div className="chat-message assistant-message"><b>Ask the Guide</b><p className="thinking">Working on your answer…</p></div>}
        <div ref={bottomRef}/>
      </div>
      {error && <div className="ask-guide-error" role="alert">{error}</div>}

      <form className="ask-guide-form" onSubmit={sendMessage} style={{flexWrap:"wrap"}}><small style={{width:"100%"}}>{useAI?"Admin test · excluded from public history":sponsor?"Public for 24 hours. Mainnet AI receives your question and public sources. Topic and citation counts may remain. Leave out personal details and secrets.":"Free Q&A is published permanently. Leave out personal details, secrets and addresses."}</small><textarea aria-label={home?title+' question':'Guide question'} value={draft} onChange={e => setDraft(e.target.value)} placeholder={home?(sponsor?'Ask Lightchain Intelligence…':'Ask about a project…'):connection?'Ask a question about a project or technology…':'Connect your wallet to ask questions…'} rows={2} maxLength={4000} disabled={loading||!connection}/><button type="submit" disabled={blocked || !connection || !draft.trim() || (useAI && (!model || !session || status!=='ready' || (quota?.remaining===0 && quota.day===new Date().toISOString().slice(0,10)))) || loading} aria-label={useAI?'Send admin question':sponsor?'Ask sponsored chatbot':'Ask free Light Guide'}><Send size={17}/></button></form>
      {!home&&
      <p className="ask-guide-disclaimer">Mainnet integration preview. AI responses can be inaccurate and are not endorsements. Do not enter secrets, wallet credentials, or private information. Free directory questions never use LCAI. Sponsored and admin inference may consume the API key's prepaid LCAI balance.</p>}
    </div>
  </section>;
}


