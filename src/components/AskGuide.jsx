import React, { useEffect, useRef, useState } from 'react';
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
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [job, setJob] = useState(null);
  const bottomRef = useRef(null);
  const conversationId = useRef('guide-' + (window.crypto?.randomUUID?.() || Date.now()));

  async function loadModels() {
    setStatus('loading');
    setError('');
    try {
      const response = await fetch('/api/lightchain/models', { headers: { Accept: 'application/json' } });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Model discovery is unavailable.');
      const available = Array.isArray(data.data) ? data.data : [];
      setModels(available); if(!available.length) setUseAI(false);
      setModel(current => available.some(item => item.id === current) ? current : (available[0]?.id || ''));
      setStatus(available.length ? 'ready' : 'empty');
    } catch (err) {
      setStatus('error'); setUseAI(false); setModel(''); setModels([]);
      setError('AI is offline. Directory search still works.');
    }
  }

  useEffect(() => { loadModels(); }, []);
  useEffect(() => { if (messages.length) bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages, loading]);

  async function sendMessage(event) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || loading || (useAI && !model)) return;
    const next = [...messages, { role: 'user', content: text }];
    setMessages(next);
    setDraft('');
    const {records, unsupported} = retrieve(text,project?.id);
    const reply = (content,ai=false) => setMessages([...next,{role:'assistant',content,records,ai}]);
    setError('');
    setJob(null);
    if (!records.length || unsupported) return reply('Unknown from these sources. The Guide cannot verify live claims or assess safety.');
    if (!useAI) return reply('Matching directory information. Other details are unconfirmed.');
    setLoading(true);
    try {
      const response = await fetch('/api/lightchain/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ model, projectId:project?.id, messages:[{role:'user',content:text}], conversation_id: conversationId.current }),
      });
      const data = await response.json();
      if (!response.ok) {
        const err = new Error(data.error || 'The Guide could not complete that request.');
        err.retryAfter = data.retryAfter;
        throw err;
      }
      reply(data.answer,true);
      setJob(data.lightchain || null);
    } catch (err) {
      reply("AI unavailable. Here are the directory records.");
      setError(err.message || 'The request failed. Please try again.');
      if (err.retryAfter) setError(current => current + ' Retry after ' + err.retryAfter + ' seconds.');
    } finally {
      setLoading(false);
    }
  }

  return <section id="ask-guide" className="ask-guide-section">
    <div className="ask-guide-heading">
      <div><span className="eyebrow">LIGHTCHAIN INTELLIGENCE</span><h2>Ask <em>{project ? 'about '+project.name : 'the Guide'}</em></h2><p>Search the directory for free or choose Lightchain AI for an explanation.</p></div>
      <span className="ai-mark"><Bot size={25}/></span>
    </div>
    <div className="ask-guide-panel">
      <div className="ask-guide-toolbar"><span className={status === 'ready' ? 'api-status online' : 'api-status'}><i/> {status === 'ready' ? 'AI models available' : status === 'loading' ? 'Checking API…' : status === 'empty' ? 'No models available' : 'Directory only'}</span>
        <div className="model-controls"><label htmlFor="guide-model">Model</label><select id="guide-model" value={model} onChange={e => setModel(e.target.value)} disabled={!models.length || loading}>{models.map(item => <option key={item.id} value={item.id}>{item.id}</option>)}</select><button type="button" className="icon-action" onClick={loadModels} disabled={loading} aria-label="Refresh models"><RefreshCw size={15}/></button></div>
      </div>
      <div className="guide-choice">
        <label><input type="checkbox" checked={useAI} disabled={!model || loading} onChange={e=>setUseAI(e.target.checked)}/> Use Lightchain AI · sends text to Mainnet API and may consume LCAI</label>
        {(project?['What does this project do?', 'What is planned?']:['Mainnet vs Testnet','Gaming communities','How do I submit?']).map(q=><button key={q} onClick={()=>setDraft(q)}>{q}</button>)}
      </div>
      <div className="ask-guide-messages" aria-live="polite">
        {messages.length === 0 && <div className="ask-guide-empty"><Bot size={30}/><b>Your questions start here.</b><span>Ask about a listed project, a blockchain concept, or how to get started exploring an ecosystem.</span></div>}
        {messages.map((message, index) => <article key={index} className={message.role === 'user' ? 'chat-message user-message' : 'chat-message assistant-message'}><b>{message.role === 'user' ? 'You' : message.ai?'Lightchain AI':'Directory'}</b><p>{message.content}</p>{message.records && <Evidence records={message.records} onOpen={onOpen}/>}</article>)}
        {loading && <div className="chat-message assistant-message"><b>Ask the Guide</b><p className="thinking">Working on your answer…</p></div>}
        <div ref={bottomRef}/>
      </div>
      {error && <div className="ask-guide-error" role="alert">{error}</div>}
      {job && <div className="job-proof"><ShieldCheck size={16}/><span>Lightchain job submitted</span>{job.job_id && <code>{job.job_id}</code>}{job.tx_hash && <a href={`https://mainnet.lightscan.app/tx/${job.tx_hash}`} target="_blank" rel="noreferrer">View transaction <ExternalLink size={12}/></a>}</div>}
      <form className="ask-guide-form" onSubmit={sendMessage}><textarea value={draft} onChange={e => setDraft(e.target.value)} placeholder="Ask a question about a project or technology…" rows={2} maxLength={4000} disabled={loading}/><button type="submit" disabled={!draft.trim() || (useAI && !model) || loading} aria-label="Send question"><Send size={17}/></button></form>
      <p className="ask-guide-disclaimer">Mainnet integration preview. AI responses can be inaccurate and are not endorsements. Do not enter secrets, wallet credentials, or private information. Requests may consume the API key's prepaid LCAI balance.</p>
    </div>
  </section>;
}

