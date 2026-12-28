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

export default function AskGuide({project,onOpen,context}) {
  const {data:progress,sync}=useBadges();
  const [useAI,setUseAI] = useState(false);
  const [sponsor,setSponsor]=useState(false)
  const [enabled,enable]=useState(false)
  const [freeLeft,setLeft]=useState(null)
  const day=useChatDay()
  const [remaining,setRemaining]=useState(0)
  const [used,setUsed]=useState(null)
  useEffect(()=>{
    let live=true
    const refresh=()=>fetch('/api/questions?sponsor=status').then(r=>r.json()).then(x=>{
      if(!live)return
      enable(x.enabled===true)
      setRemaining(x.remaining||0)
      if(!x.enabled||!x.remaining)setSponsor(false)
    }).catch(()=>{if(live){enable(false);setSponsor(false)}})
    refresh()
    window.addEventListener('guide-budget',refresh)
    window.addEventListener('focus',refresh)
    return ()=>{live=false;window.removeEventListener('guide-budget',refresh);window.removeEventListener('focus',refresh)}
  },[day])
  const [models, setModels] = useState([]);
  const [model, setModel] = useState('');
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState(()=>{try{const q=sessionStorage.getItem('guide-prompt')||'';sessionStorage.removeItem('guide-prompt');return q}catch{return ''}});
  useEffect(()=>{const suggest=e=>setDraft(old=>old||e.detail);window.addEventListener('guide-suggest',suggest);return ()=>window.removeEventListener('guide-suggest',suggest)},[]);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('locked');
  const [error, setError] = useState('');
  const previousAddress=useRef(null);
  const bottomRef = useRef(null);
  const {session,setSession,freeSession,setFreeSession,connection,openWallet}=useWallet();
  const [quota,setQuota] = useState(null);

  const version=useRef(0);
  function disconnect(){setSession(null)}
  useEffect(()=>{
    version.current++;
    setSponsor(false);setLeft(null);setQuota(null);setUseAI(false);setModels([]);setModel('');setStatus('locked');
    setLoading(false);setError('');setMessages([]);
    if(previousAddress.current && previousAddress.current!==connection?.address)setDraft('');
    previousAddress.current=connection?.address;
    if(session)loadModels();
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
    if (!text || loading || (useAI && (!model || !session || status!=='ready' || (quota?.remaining===0 && quota.day===new Date().toISOString().slice(0,10))))) return;
    const currentVersion=version.current;
    const next = [...messages, { role: 'user', content: text }];
    setMessages(next);
    setDraft('');
    const {records:localRecords} = retrieve(text,project?.id);
    let records=localRecords, alternatives=[];
    const reply = (content,ai=false,developerSources=[],job=null) => setMessages([...next,{role:'assistant',content,records,ai,developerSources,job,alternatives}]);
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
          body:JSON.stringify({action:'knowledge-search',publish:true,project:project?.id,text})});
        const data=await response.json();
        if(currentVersion!==version.current)return;
        if(data.allowance)setLeft(data.allowance);
        if(response.status===403){setFreeSession(null);if(session)disconnect();}
        if(!response.ok)throw Error(data.error||'Free Guide unavailable. Try again.');
        records=data.records||[];alternatives=data.alternatives||[];
        if(records.length&&!data.unsupported)sync(text,records[0]?.id||project?.id);
        if(data.published)window.dispatchEvent(new Event('guide-public-answer'))
        else setError('Answer received but the public archive could not save it.')
        reply(data.answer,false,data.replies||[])
      }catch(err){
        if(currentVersion===version.current){setMessages(messages);setDraft(text);setError(err.message||'Connect and verify your wallet to continue.');}
      }finally{if(currentVersion===version.current)setLoading(false);}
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
        body: JSON.stringify({ sponsored:sponsor,publish:sponsor,model, projectId:project?.id, messages:[{role:'user',content:text}] }),
      });
      const data = await response.json();
      if (currentVersion!==version.current) return;
      if (response.status===403) { setFreeSession(null);disconnect(); setError(data.error); return; }
      if(sponsor){
        setSponsor(false)
        if(data.quota?.remaining===0)setUsed(connection.address+day)
        window.dispatchEvent(new Event('guide-budget'))
      }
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
      if(!data.unsupported && records.length && data.answer && !data.answer.startsWith('Unknown from'))sync(text,records[0]?.id||project?.id);
      reply(data.answer,true,data.developerSources,data.lightchain ? {...data.lightchain,input:text,project:project?.id||null,answer:data.answer,sources:[...(data.sources||[]),...(data.developerSources||[]).map(r=>r.name+" · "+(r.role==="website"?"public website excerpt":(r.role||"developer")+" answer")+" "+r.date)],received:new Date().toISOString()} : null);
    } catch (err) {
      if (currentVersion!==version.current) return;
      reply("AI unavailable. No automatic retry. Check the message below.");
      setError(err.message || 'The request failed. Please try again.');
      if (err.retryAfter) setError(current => current + ' Retry after ' + err.retryAfter + ' seconds.');
    } finally {
      if (currentVersion===version.current) setLoading(false);
    }
  }

  return <section id={context!==undefined?"ask-context":"ask-guide"} className="ask-guide-section">
    <div className="ask-guide-heading">
      <div><span className="eyebrow">LIGHTCHAIN INTELLIGENCE</span><h2>Ask <em>{project ? 'about '+project.name : 'the Guide'}</em></h2><p>Five free directory questions per wallet daily. {enabled?'One sponsored question per wallet, in any order.':'Sponsored answers are paused.'} Resets at midnight UTC.</p>{enabled&&<p role="status">{remaining} of 5 sponsored calls left across Light Guide today. {used===connection?.address+day?"You used your sponsored call.":""}</p>}</div>
      <span className="ai-mark"><Bot size={25}/></span>
    </div>
    {context&&<p>Asking about {reference(context)?.name||context}</p>}<div className="ask-guide-panel">
      <div className="guide-choice">
        <button onClick={openWallet}>{connection?'Wallet · '+connection.address.slice(-4):'Connect wallet'}</button>
        {session ? <>
          {quota && <span>{quota.remaining} of 5 AI questions left · resets 00:00 UTC</span>}
          <button onClick={disconnect}>Sign out of AI</button>
        </> : connection && <button disabled={loading || status==='loading'} onClick={loadModels}>Sign in as admin</button>}
      </div>
      {quota?.topics?.length>0 && <div className="guide-choice">
        <b>Today’s Guide topics</b>
        {quota.topics.map(([name,count])=>{
          const entry=retrieve(name).records.find(r=>r.name===name);
          return entry ? <button key={name} onClick={()=>setDraft('Tell me about '+name)}>{name} · {count}</button> : <span key={name}>{name} · {count}</span>;
        })}
      </div>}
      {session && <div className="ask-guide-toolbar"><span className={status === 'ready' ? 'api-status online' : 'api-status'}><i/> {status === 'ready' ? 'AI models available' : status === 'loading' ? 'Checking API…' : status === 'empty' ? 'No models available' : 'Directory only'}</span>
        <div className="model-controls"><label htmlFor="guide-model">Model</label><select id="guide-model" value={model} onChange={e => setModel(e.target.value)} disabled={!models.length || loading}>{models.map(item => <option key={item.id} value={item.id}>{item.id}</option>)}</select><button type="button" className="icon-action" onClick={loadModels} disabled={loading || status==='loading'} aria-label="Refresh models"><RefreshCw size={15}/></button></div>
      </div>}
      <div className="guide-choice">
         {freeLeft?.day===new Date().toISOString().slice(0,10)&&<span>{freeLeft.remaining} of 5 free questions left</span>}
        {connection&&enabled&&<label><input type="checkbox" checked={sponsor} disabled={loading||remaining===0||used===connection?.address+day} onChange={e=>{setSponsor(e.target.checked);setUseAI(false)}}/> Use today’s sponsored answer · Guide pays. Sends your question and public sources to Mainnet AI. A dispatched call counts even on timeout.</label>}
        {session && !sponsor && <label><input type="checkbox" checked={useAI} disabled={!model || loading} onChange={e=>setUseAI(e.target.checked)}/> Admin test · sends your question and public evidence to the Mainnet API and counts topics for Guide suggestions</label>}
        {(context?.startsWith('Light Finance')?['How does this work?','What fees apply?','What is locked?']:context?['Explain this lesson','What can I practice?']:project?['What does this project do?', 'What is planned?']:['What is the difference between Lightchain Mainnet and Testnet?','Gaming communities','How do I submit?','What is LightVault?','Explore the DEX scanner']).map(q=><button key={q} disabled={!connection} onClick={()=>setDraft(q)}>{q}</button>)}
      </div>
      <BadgePrompt open={()=>openWallet('badges')}/>
      <div className="ask-guide-messages"  aria-live="polite">
        {messages.length === 0 && <div className="ask-guide-empty"><Bot size={30}/><b>{connection?'Your questions start here.':'Connect your wallet to ask questions.'}</b><span>{connection?'Your first free question may request a wallet signature. No payment required.':'You can still browse the directory and public Q&A without connecting.'}</span>{!connection&&<button onClick={openWallet}>Connect wallet</button>}</div>}
        {messages.map((message, index) => <article key={index} className={message.role === 'user' ? 'chat-message user-message' : 'chat-message assistant-message'}><b>{message.role === 'user' ? 'You' : message.ai?'Lightchain AI':'Directory'}</b>{message.role==='user' && <BadgeStrip badges={progress?.badges}/>}<p>{message.content}</p>{message.alternatives?.length>0&&<section className="guide-alternatives"><strong>Other platforms to explore</strong>{message.alternatives.map(p=><button key={p.id} onClick={()=>onOpen(p)}><b>{p.name} →</b><span>{p.summary}</span><small>{p.status} · Check availability</small></button>)}</section>}{message.role==='assistant'&&<SourceCheck records={message.records} replies={message.developerSources}/>}{message.job && <JobProof job={message.job}/>}{message.records?.length>0 && <details className="guide-sources"><summary>View sources · {message.records.length+(message.developerSources?.length||0)}</summary><Evidence records={message.records} onOpen={onOpen} replies={message.developerSources}/></details>}{message.role==='assistant'&&<a className="lg-feedback" href="#learning" onClick={()=>{try{sessionStorage.setItem('guide-feedback',JSON.stringify({project:project?.id||message.records?.find(p=>p.id)?.id||''}))}catch{}}}>Review or improve this answer →</a>}</article>)}
        {loading && <div className="chat-message assistant-message"><b>Ask the Guide</b><p className="thinking">Working on your answer…</p></div>}
        <div ref={bottomRef}/>
      </div>
      {error && <div className="ask-guide-error" role="alert">{error}</div>}

      <form className="ask-guide-form" onSubmit={sendMessage} style={{flexWrap:"wrap"}}><small style={{width:"100%"}}>{useAI?"Admin test · excluded from public history":"Public Q&A · Visible to everyone until midnight UTC. Sponsored topics and citation counts may be retained. Leave out personal details, secrets and addresses."}</small><textarea aria-label="Guide question" value={draft} onChange={e => setDraft(e.target.value)} placeholder={connection?'Ask a question about a project or technology…':'Connect your wallet to ask free questions…'} rows={2} maxLength={4000} disabled={loading||!connection}/><button type="submit" disabled={!connection || !draft.trim() || (useAI && (!model || !session || status!=='ready' || (quota?.remaining===0 && quota.day===new Date().toISOString().slice(0,10)))) || loading} aria-label={useAI?"Send admin question":"Post public question"}><Send size={17}/></button></form>
      <p className="ask-guide-disclaimer">Mainnet integration preview. AI responses can be inaccurate and are not endorsements. Do not enter secrets, wallet credentials, or private information. Free directory questions never use LCAI. Sponsored and admin inference may consume the API key's prepaid LCAI balance.</p>
    </div>
  </section>;
}


