import useChatDay from './useChatDay'
import React,{useEffect,useState} from 'react'

export default function PublicChat({devs=false,latest=false,paid=false,compact=false}){
 const day=useChatDay()
 const [rows,setRows]=useState([]),[cursor,setCursor]=useState(null)
 const [status,setStatus]=useState('loading')
 useEffect(()=>{
   let controller
   async function load(event){
     if(event?.detail&&(event.detail.paid!==paid||event.detail.devs!==devs||compact))return
     controller?.abort()
     controller=new AbortController()
     const {signal}=controller
     const page=event?.detail?.paid===paid?event.detail.cursor:null
     if(event?.detail&&!page)return
     setStatus('loading')
     try{
       const url=(devs?'/api/questions?chat=devs':'/api/questions?chat=public&service='+(paid?'sponsored':'directory'))+(compact?'&latest=1':page?'&cursor='+encodeURIComponent(page):'')
       const res=await fetch(url,{signal,cache:'no-store'})
       if(!res.ok)throw Error()
       const data=await res.json()
       if(signal.aborted)return
       if(!Array.isArray(data.rows))throw Error()
       setRows(old=>page?[...old,...data.rows]:data.rows)
       setCursor(data.cursor)
       setStatus('ready')
     }catch{if(!signal.aborted)setStatus('error')}
   }
   setRows([]);setCursor(null);load()
   window.addEventListener('guide-public-answer',load)
   const refresh=()=>{if(!document.hidden)load()}
   document.addEventListener('visibilitychange',refresh)
   return ()=>{controller?.abort();document.removeEventListener('visibilitychange',refresh);window.removeEventListener('guide-public-answer',load)}
 },[latest,day,paid,compact,devs])
 useEffect(()=>{
   if(!paid||!rows.length)return
   const expire=()=>setRows(old=>old.filter(r=>r.expiresAt>Date.now()))
   const timer=setTimeout(expire,Math.max(0,Math.min(...rows.map(r=>r.expiresAt))-Date.now()+10))
   document.addEventListener('visibilitychange',expire)
   return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',expire)}
 },[paid,rows])
 if(compact){
   const row=rows[0]
   return <a className="latest-link" href={paid?'#chatbot-answers':'#answers'}>
     <span>{paid?'Sponsored · 24h':'Free archive'}</span>
     <strong>{row?.question||(status==='loading'?'Loading…':status==='error'?'Open archive':'No questions yet')}</strong>
     <span aria-hidden="true">→</span>
   </a>
 }
 const label=devs?'Ask the Devs':paid?'Sponsored chatbot · last 24 hours':'Light Guide · free archive'
 return <section className="panel" style={{marginBlock:16,padding:18,overflowWrap:'anywhere'}}>
   <span className="eyebrow">LIGHTCHAIN INTELLIGENCE</span>
   {latest?<h2>{label}</h2>:<h1>{label}</h1>}
   <nav className="tabs8" aria-label="Public answers">
     <a href="#dev-answers" aria-current={devs?'page':undefined}>Ask the Devs</a>
     <a href="#answers" aria-current={!paid&&!devs?'page':undefined}>Free Guide</a>
     <a href="#chatbot-answers" aria-current={paid?'page':undefined}>Sponsored · 24h</a>
     <button onClick={()=>window.dispatchEvent(new Event('guide-public-answer'))}>Refresh</button>
   </nav>
   <p>{devs?'Public project questions and replies, including those still awaiting an answer.':paid?'Each answer expires 24 hours after posting.':'Free questions and answers stay public permanently.'}</p>
   {rows.map((r,i)=><article key={r.date+'-'+i+'-'+r.question} style={{borderBottom:'1px solid #384361',paddingBlock:14}}>
     <small>{r.kind} · {new Date(r.date).toLocaleString()}</small>
     <details open={!latest||i===0}>
     <summary style={{cursor:'pointer',fontWeight:700,paddingBlock:10}}>{r.question}</summary>
     <div style={{whiteSpace:'pre-wrap'}}>{r.answer||'Awaiting a reply'}</div>
     {devs&&<a href={'#project/'+r.project+'/qa/'+r.id}>Open project discussion →</a>}
     {r.links?.map(link=><p key={link.n}><a href={link.url} target="_blank" rel="noopener noreferrer">[{link.n}] {link.name} · {link.label} ↗</a></p>)}
     {r.jobId&&<small>Job ID <code>{r.jobId}</code></small>}
     </details>
   </article>)}
   {status==='ready'&&!rows.length&&<p>{devs||paid?'No public answers yet.':'No saved public Guide answers yet. Admin tests and older private chats are excluded.'}</p>}
   {status==='loading'&&<p>Loading answers…</p>}
   {status==='error'&&<button onClick={()=>window.dispatchEvent(new Event('guide-public-answer'))}>Retry loading answers</button>}
   <div className="guide-choice">
     {devs?<a className="secondary-link" href="#explore">Choose a dApp →</a>:<a className="secondary-link" href={latest?(paid?'#chatbot-answers':'#answers'):(paid?'#chatbot':'#guide')}>{latest?'Open full answers →':'Ask a question →'}</a>}
     {cursor&&status==='ready'&&<button onClick={()=>window.dispatchEvent(new CustomEvent('guide-public-answer',{detail:{cursor,paid,devs}}))}>Older answers</button>}
   </div>
 </section>
}
