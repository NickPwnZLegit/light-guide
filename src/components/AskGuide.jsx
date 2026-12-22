import {BadgePrompt,BadgeStrip,useBadges} from './Badges';
import JobProof from './JobProof';
import {useWallet} from './WalletContext';
import React, { useEffect, useRef, useState } from 'react';
import { signIn } from './guideWallet';
import { Evidence } from './Intelligence';
import { retrieve, explain } from '../data/evidence';
import { Bot, Send, RefreshCw } from 'lucide-react';

export default function AskGuide({project,onOpen}) {
  const {data:progress,sync}=useBadges();
  const [useAI,setUseAI] = useState(false);
  const [models, setModels] = useState([]);
  const [model, setModel] = useState('');
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('locked');
  const [error, setError] = useState('');
  const previousAddress=useRef(null);
  const bottomRef = useRef(null);
  const {session,setSession,connection,openWallet}=useWallet();
  const [quota,setQuota] = useState(null);

  const version=useRef(0);
  function disconnect(){setSession(null)}
  useEffect(()=>{
    version.current++;
    setQuota(null);setUseAI(false);setModels([]);setModel('');setStatus('locked');
    setLoading(false);setError('');setMessages([]);
    if(previousAddress.current && previousAddress.current!==connection?.address)setDraft('');
    previousAddress.current=connection?.address;
    if(session)loadModels();
    return ()=>{version.current++};
  },[connection,session]);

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
      panel.scrollIntoView({block:'start'});
  },[messages,loading]);

  async function sendMessage(event) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || loading || (useAI && (!model || !session || status!=='ready' || (quota?.remaining===0 && quota.day===new Date().toISOString().slice(0,10))))) return;
    const currentVersion=version.current;
    const next = [...messages, { role: 'user', content: text }];
    setMessages(next);
    setDraft('');
    const {records, unsupported} = retrieve(text,project?.id);
    const reply = (content,ai=false,developerSources=[],job=null) => setMessages([...next,{role:'assistant',content,records,ai,developerSources,job}]);
    setError('');

    if (!useAI && (!records.length || unsupported)) return reply('Unknown from these sources. The Guide cannot verify live claims or assess safety.');
    if (!useAI) {
      setLoading(true);
      let sources=[];
      try {
        const response=await fetch('/api/questions',{method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({action:'knowledge-search',project:project?.id,text})});
        if(response.ok) sources=(await response.json()).replies||[];
      } catch {}
      if(currentVersion!==version.current)return;
      const notes=sources.map((r,i)=>r.name+' · '+(r.role==='administrator'?'Administrator':'Developer')+' statement ('+r.date.slice(0,10)+') ['+(records.length+i+1)+']: '+r.excerpt);
      const caveat=sources.length?'\n\nContributor statements (not independently verified; check differing dates or claims):\n\n'+notes.join('\n\n'):'';
      sync(text,project?.id);reply(explain(text,records)+caveat,false,sources);setLoading(false);return;
    }
    setLoading(true);
    try {
      const response = await fetch('/api/lightchain/chat', {
        method: 'POST',
        headers: { Authorization:'Bearer '+session.token, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ model, projectId:project?.id, messages:[{role:'user',content:text}] }),
      });
      const data = await response.json();
      if (currentVersion!==version.current) return;
      if (response.status===403) { disconnect(); setError(data.error); return; }
      if (data.quota) setQuota(data.quota);
      else if (response.headers.has('X-Guide-Remaining'))
        setQuota(q=>({...q,remaining:Number(response.headers.get('X-Guide-Remaining'))}));
      if (!response.ok) {
        const err = new Error(data.error || 'The Guide could not complete that request.');
        err.retryAfter = data.retryAfter;
        throw err;
      }
      if(!unsupported && records.length && data.answer && !data.answer.startsWith('Unknown from'))sync(text,project?.id);
      reply(data.answer,true,data.developerSources,data.lightchain ? {...data.lightchain,input:text,project:project?.id||null,answer:data.answer,sources:[...(data.sources||[]),...(data.developerSources||[]).map(r=>r.name+" · "+(r.role||"developer")+" answer "+r.date)],received:new Date().toISOString()} : null);
    } catch (err) {
      if (currentVersion!==version.current) return;
      reply("AI unavailable. Here are the directory records.");
      setError(err.message || 'The request failed. Please try again.');
      if (err.retryAfter) setError(current => current + ' Retry after ' + err.retryAfter + ' seconds.');
    } finally {
      if (currentVersion===version.current) setLoading(false);
    }
  }

  return <section id="ask-guide" className="ask-guide-section">
    <div className="ask-guide-heading">
      <div><span className="eyebrow">LIGHTCHAIN INTELLIGENCE</span><h2>Ask <em>{project ? 'about '+project.name : 'the Guide'}</em></h2><p>Free directory answers include relevant project contributions. Advanced AI is administrator-only.</p></div>
      <span className="ai-mark"><Bot size={25}/></span>
    </div>
    <div className="ask-guide-panel">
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
        {session && <label><input type="checkbox" checked={useAI} disabled={!model || loading} onChange={e=>setUseAI(e.target.checked)}/> Use Lightchain AI · sends text to the Mainnet API and counts topics for Guide suggestions</label>}
        {(project?['What does this project do?', 'What is planned?']:['What is the difference between Lightchain Mainnet and Testnet?','Gaming communities','How do I submit?','What is LightVault?','Explore the DEX scanner']).map(q=><button key={q} onClick={()=>setDraft(q)}>{q}</button>)}
      </div>
      <BadgePrompt open={()=>openWallet('badges')}/>
      <div className="ask-guide-messages"  aria-live="polite">
        {messages.length === 0 && <div className="ask-guide-empty"><Bot size={30}/><b>Your questions start here.</b><span>Ask about a listed project, a blockchain concept, or how to get started exploring an ecosystem.</span></div>}
        {messages.map((message, index) => <article key={index} className={message.role === 'user' ? 'chat-message user-message' : 'chat-message assistant-message'}><b>{message.role === 'user' ? 'You' : message.ai?'Lightchain AI':'Directory'}</b>{message.role==='user' && <BadgeStrip badges={progress?.badges}/>}<p>{message.content}</p>{message.job && <JobProof job={message.job}/>}{message.records?.length>0 && <details className="guide-sources"><summary>View sources · {message.records.length+message.developerSources.length}</summary><Evidence records={message.records} onOpen={onOpen} replies={message.developerSources}/></details>}</article>)}
        {loading && <div className="chat-message assistant-message"><b>Ask the Guide</b><p className="thinking">Working on your answer…</p></div>}
        <div ref={bottomRef}/>
      </div>
      {error && <div className="ask-guide-error" role="alert">{error}</div>}

      <form className="ask-guide-form" onSubmit={sendMessage}><textarea aria-label="Guide question" value={draft} onChange={e => setDraft(e.target.value)} placeholder="Ask a question about a project or technology…" rows={2} maxLength={4000} disabled={loading}/><button type="submit" disabled={!draft.trim() || (useAI && (!model || !session || status!=='ready' || (quota?.remaining===0 && quota.day===new Date().toISOString().slice(0,10)))) || loading} aria-label="Send question"><Send size={17}/></button></form>
      <p className="ask-guide-disclaimer">Mainnet integration preview. AI responses can be inaccurate and are not endorsements. Do not enter secrets, wallet credentials, or private information. Requests may consume the API key's prepaid LCAI balance.</p>
    </div>
  </section>;
}


