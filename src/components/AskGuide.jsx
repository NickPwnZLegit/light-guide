import React, { useEffect, useRef, useState } from 'react';
import { categories } from '../data/categories';
import { projects } from '../data/projects';
import { Bot, Send, RefreshCw, ShieldCheck, ExternalLink } from 'lucide-react';

const DIRECTORY_CONTEXT = categories.map(category => {
  const entries = projects.filter(project => project.categoryIds.includes(category.id));
  return `${category.name}: ${entries.length ? entries.map(project => `${project.name} (${project.summary}; status: ${project.status})`).join('; ') : 'No projects currently listed'}`;
}).join('\n');

const SYSTEM_PROMPT = `You are Ask the Guide, an impartial educational assistant for a standalone directory of public projects. Use this current directory catalog when answering questions about listed projects.

DIRECTORY CATALOG:
${DIRECTORY_CONTEXT}

When asked about DEXs, swaps, trading, or Cronos DeFi, use the DEX & Trading and related categories from the current catalog and distinguish active verified data from directory references that still need checking. Explain that the DEX Scanner is a separate public market-data search powered by DEX Screener; it is informational, does not connect wallets, and does not execute trades. Never tell users a token is safe or recommend buying or selling it. When asked about gaming communities, explicitly include PwnZ and explain that it is listed under Gaming & Game Communities. When asked about social platforms, include Light of Hope Social Network. When asked about food or pantry networks, include Light of Hope Pantry. When asked about libraries or learning resources, include Light of Hope Library. LightVault belongs under Wallets & Digital Finance. Do not omit a matching listed project just because it is associated with the Light of Hope network. Explain that category listings are separate project entries within the directory. Distinguish current capabilities from plans, and encourage users to verify details through official project sources. Do not imply endorsement or approval unless the directory explicitly says so. Light of Hope is one listed network among others, not the owner of this Guide. Never request or accept API keys, passwords, wallet seed phrases, private keys, or confidential personal/member information. If a user shares a secret, tell them to revoke or rotate it and do not repeat it.`;

export default function AskGuide() {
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
      setModels(available);
      setModel(current => available.some(item => item.id === current) ? current : (available[0]?.id || ''));
      setStatus(available.length ? 'ready' : 'empty');
    } catch (err) {
      setStatus('error');
      setError(err.message || 'Could not load available models.');
    }
  }

  useEffect(() => { loadModels(); }, []);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages, loading]);

  async function sendMessage(event) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || !model || loading) return;
    const next = [...messages, { role: 'user', content: text }];
    setMessages(next);
    setDraft('');
    setLoading(true);
    setError('');
    setJob(null);
    try {
      const response = await fetch('/api/lightchain/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ model, messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...next], conversation_id: conversationId.current }),
      });
      const data = await response.json();
      if (!response.ok) {
        const err = new Error(data.error || 'The Guide could not complete that request.');
        err.retryAfter = data.retryAfter;
        throw err;
      }
      setMessages(current => [...current, { role: 'assistant', content: data.answer }]);
      setJob(data.lightchain || null);
    } catch (err) {
      setError(err.message || 'The request failed. Please try again.');
      if (err.retryAfter) setError(current => current + ' Retry after ' + err.retryAfter + ' seconds.');
    } finally {
      setLoading(false);
    }
  }

  return <section className="ask-guide-section" id="ask-guide">
    <div className="ask-guide-heading">
      <div><span className="eyebrow">LIGHTCHAIN AI · MAINNET</span><h2>Ask the <em>Guide.</em></h2><p>Explore projects, technology, and ecosystem concepts with an AI-powered guide.</p></div>
      <span className="ai-mark"><Bot size={25}/></span>
    </div>
    <div className="ask-guide-panel">
      <div className="ask-guide-toolbar"><span className={status === 'ready' ? 'api-status online' : 'api-status'}><i/> {status === 'ready' ? 'Mainnet connected' : status === 'loading' ? 'Checking API…' : status === 'empty' ? 'No models available' : 'Connection unavailable'}</span>
        <div className="model-controls"><label htmlFor="guide-model">Model</label><select id="guide-model" value={model} onChange={e => setModel(e.target.value)} disabled={!models.length || loading}>{models.map(item => <option key={item.id} value={item.id}>{item.id}</option>)}</select><button type="button" className="icon-action" onClick={loadModels} disabled={loading} aria-label="Refresh models"><RefreshCw size={15}/></button></div>
      </div>
      <div className="ask-guide-messages" aria-live="polite">
        {messages.length === 0 && <div className="ask-guide-empty"><Bot size={30}/><b>Your questions start here.</b><span>Ask about a listed project, a blockchain concept, or how to get started exploring an ecosystem.</span></div>}
        {messages.map((message, index) => <article key={index} className={message.role === 'user' ? 'chat-message user-message' : 'chat-message assistant-message'}><b>{message.role === 'user' ? 'You' : 'Ask the Guide'}</b><p>{message.content}</p></article>)}
        {loading && <div className="chat-message assistant-message"><b>Ask the Guide</b><p className="thinking">Working on your answer…</p></div>}
        <div ref={bottomRef}/>
      </div>
      {error && <div className="ask-guide-error" role="alert">{error}</div>}
      {job && <div className="job-proof"><ShieldCheck size={16}/><span>Lightchain job submitted</span>{job.job_id && <code>{job.job_id}</code>}{job.tx_hash && <a href={`https://testnet.lightscan.app/tx/${job.tx_hash}`} target="_blank" rel="noreferrer">View transaction <ExternalLink size={12}/></a>}</div>}
      <form className="ask-guide-form" onSubmit={sendMessage}><textarea value={draft} onChange={e => setDraft(e.target.value)} placeholder="Ask a question about a project or technology…" rows={2} maxLength={4000} disabled={status !== 'ready' || loading}/><button type="submit" disabled={!draft.trim() || !model || status !== 'ready' || loading} aria-label="Send question"><Send size={17}/></button></form>
      <p className="ask-guide-disclaimer">Mainnet integration preview. AI responses can be inaccurate and are not endorsements. Do not enter secrets, wallet credentials, or private information. Requests may consume the API key's prepaid LCAI balance.</p>
    </div>
  </section>;
}
