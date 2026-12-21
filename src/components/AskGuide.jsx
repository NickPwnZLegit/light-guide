import DevInbox from './DevInbox';
import WalletBalances from './WalletBalances';
import React, { useEffect, useRef, useState } from 'react';
import { connectGuide, signIn, pairingEnabled } from './guideWallet';
import { Evidence } from './Intelligence';
import { retrieve } from '../data/evidence';
import { Bot, Send, RefreshCw, ShieldCheck, ExternalLink } from 'lucide-react';

export default function AskGuide({project,onOpen}) {
  const [useAI,setUseAI] = useState(false);
  const [models, setModels] = useState([]);
  const [model, setModel] = useState('');
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('locked');
  const [error, setError] = useState('');
  const [job, setJob] = useState(null);
  const bottomRef = useRef(null);
  const [session,setSession] = useState(null);
  const [quota,setQuota] = useState(null);

  const [connection,setConnection] = useState(null);
  const version = useRef(0);
  async function connect(pair) {
    setError(''); setStatus('loading');
    try { setConnection(await connectGuide(pair)); }
    catch (e) { setError(e.message || 'Connection cancelled.'); }
    finally { setStatus('locked'); }
  }
  function disconnect() {
    version.current++;
    if (connection?.pair && connection.wallet.session) connection.wallet.disconnect().catch(()=>{});
    setConnection(null);
    setSession(null); setQuota(null); setUseAI(false);
    setModels([]); setModel(''); setStatus('locked'); setLoading(false);
    setError(''); setMessages([]); setDraft(''); setJob(null);
  }
  useEffect(()=>{
    const wallet = connection?.wallet;
    const events=['accountsChanged','chainChanged','disconnect'];
    events.forEach(e=>wallet?.on?.(e,disconnect));
    return ()=>events.forEach(e=>wallet?.removeListener?.(e,disconnect));
  },[connection]);
  useEffect(()=>{
    if (!session) return;
    const timer=setTimeout(disconnect,900000);
    return ()=>clearTimeout(timer);
  },[session]);

  async function loadModels() {
    const currentVersion=version.current;
    setStatus('loading');
    setError('');
    try {
      const auth = session || await signIn(connection);
      if (version.current!==currentVersion) return;
      setSession(auth);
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


  useEffect(() => { if (messages.length) bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages, loading]);

  async function sendMessage(event) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || loading || (useAI && (!model || !session || status!=='ready' || (quota?.remaining===0 && quota.day===new Date().toISOString().slice(0,10))))) return;
    const currentVersion=version.current;
    const next = [...messages, { role: 'user', content: text }];
    setMessages(next);
    setDraft('');
    const {records, unsupported} = retrieve(text,project?.id);
    const reply = (content,ai=false,developerSources=[]) => setMessages([...next,{role:'assistant',content,records,ai,developerSources}]);
    setError('');
    setJob(null);
    if (!useAI && (!records.length || unsupported)) return reply('Unknown from these sources. The Guide cannot verify live claims or assess safety.');
    if (!useAI) return reply('Matching directory information. Other details are unconfirmed.');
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
      reply(data.answer,true,data.developerSources);
      setJob(data.lightchain || null);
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
      <div><span className="eyebrow">LIGHTCHAIN INTELLIGENCE</span><h2>Ask <em>{project ? 'about '+project.name : 'the Guide'}</em></h2><p>Search freely. AI chat is limited to approved administrators.</p></div>
      <span className="ai-mark"><Bot size={25}/></span>
    </div>
    <div className="ask-guide-panel">
      <div className="guide-choice">
        {session ? <>
          <strong>{session.address.slice(0,6)}…{session.address.slice(-4)} · Admin</strong>
          {quota && <span>{quota.remaining} of 5 AI questions left · resets 00:00 UTC</span>}
          <button onClick={disconnect}>Sign out</button>
        </> : connection ? <>
          <code style={{overflowWrap:'anywhere',minWidth:0}}>{connection.address}</code>
          <button onClick={async()=>{try {await navigator.clipboard.writeText(connection.address); setError('Address copied.');} catch {setError('Select and copy the address above.');}}}>Copy address</button>
          <button disabled={loading || status==='loading'} onClick={loadModels}>Sign in as admin</button>
          <button onClick={disconnect}>Disconnect</button>
        </> : <>
          <button disabled={loading || status==='loading'} onClick={()=>connect(false)}>Connect browser wallet</button>
          {pairingEnabled && <button disabled={loading || status==='loading'} onClick={()=>connect(true)}>WalletConnect</button>}
        </>}
        <span>Connect to view balances via public network providers. Only admins sign a login message. The project pays for AI.</span>
      </div>
      {connection && <DevInbox key={"inbox-"+connection.address} connection={connection}/>}
      {connection && <WalletBalances key={connection.address} address={connection.address}/>}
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
        {(project?['What does this project do?', 'What is planned?']:['Mainnet vs Testnet','Gaming communities','How do I submit?']).map(q=><button key={q} onClick={()=>setDraft(q)}>{q}</button>)}
      </div>
      <div className="ask-guide-messages" aria-live="polite">
        {messages.length === 0 && <div className="ask-guide-empty"><Bot size={30}/><b>Your questions start here.</b><span>Ask about a listed project, a blockchain concept, or how to get started exploring an ecosystem.</span></div>}
        {messages.map((message, index) => <article key={index} className={message.role === 'user' ? 'chat-message user-message' : 'chat-message assistant-message'}><b>{message.role === 'user' ? 'You' : message.ai?'Lightchain AI':'Directory'}</b><p>{message.content}</p>{message.records && <Evidence records={message.records} onOpen={onOpen} replies={message.developerSources}/>}</article>)}
        {loading && <div className="chat-message assistant-message"><b>Ask the Guide</b><p className="thinking">Working on your answer…</p></div>}
        <div ref={bottomRef}/>
      </div>
      {error && <div className="ask-guide-error" role="alert">{error}</div>}
      {job && <div className="job-proof"><ShieldCheck size={16}/><span>Lightchain job submitted</span>{job.job_id && <code>{job.job_id}</code>}{job.tx_hash && <a href={`https://mainnet.lightscan.app/tx/${job.tx_hash}`} target="_blank" rel="noreferrer">View transaction <ExternalLink size={12}/></a>}</div>}
      <form className="ask-guide-form" onSubmit={sendMessage}><textarea value={draft} onChange={e => setDraft(e.target.value)} placeholder="Ask a question about a project or technology…" rows={2} maxLength={4000} disabled={loading}/><button type="submit" disabled={!draft.trim() || (useAI && (!model || !session || status!=='ready' || (quota?.remaining===0 && quota.day===new Date().toISOString().slice(0,10)))) || loading} aria-label="Send question"><Send size={17}/></button></form>
      <p className="ask-guide-disclaimer">Mainnet integration preview. AI responses can be inaccurate and are not endorsements. Do not enter secrets, wallet credentials, or private information. Requests may consume the API key's prepaid LCAI balance.</p>
    </div>
  </section>;
}

