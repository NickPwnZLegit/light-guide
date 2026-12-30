import useChatDay from './useChatDay'
import React,{useEffect,useState} from 'react'

export default function PublicChat({devs=false,latest=false,paid=false,compact=false}){
 const day=useChatDay()
 const [waiting,setWaiting]=useState(false)
 const [shared,setShared]=useState(null)
 async function share(row){
   const url=new URL('#project/'+row.project+'/qa/'+row.id,location.href).href
   try{
     await navigator.clipboard.writeText(url)
     setShared({id:row.id})
   }catch{setShared({id:row.id,url})}
 }
 const [rows,setRows]=useState([]),[cursor,setCursor]=useState(null)
 const [status,setStatus]=useState('loading')
 useEffect(()=>{
   let controller,empty=false,retries=0
   async function load(event){
     if(event?.detail&&(event.detail.paid!==paid||event.detail.devs!==devs||compact))return
     controller?.abort()
     controller=new AbortController()
     const {signal}=controller
     const page=event?.detail?.paid===paid?event.detail.cursor:null
     if(event?.detail&&!page)return
     setStatus('loading')
     try{
       const url=(devs?'/api/questions?chat=devs'+(waiting?'&waiting=1':''):'/api/questions?chat=public&service='+(paid?'sponsored':'directory'))+(compact?'&latest=1':page?'&cursor='+encodeURIComponent(page):'')
       const res=await fetch(url,{signal,cache:'no-store'})
       if(!res.ok)throw Error()
       const data=await res.json()
       if(signal.aborted)return
       if(!Array.isArray(data.rows))throw Error()
       empty=!page&&!data.rows.length&&!data.cursor
       setRows(old=>page?[...old,...data.rows]:data.rows)
       setCursor(data.cursor)
       setStatus('ready')
     }catch{if(!signal.aborted)setStatus('error')}
   }
   setRows([]);setCursor(null);load()
   window.addEventListener('guide-public-answer',load)
   const refresh=()=>{if(!document.hidden)load()}
   const restore=e=>{if(e.persisted)refresh()}
   window.addEventListener('pageshow',restore)
   const timer=!paid&&!devs&&!compact?setInterval(()=>{
     if(!document.hidden&&empty&&retries<3){retries++;load()}
   },30000):null
   document.addEventListener('visibilitychange',refresh)
   return ()=>{clearInterval(timer);window.removeEventListener('pageshow',restore);controller?.abort();document.removeEventListener('visibilitychange',refresh);window.removeEventListener('guide-public-answer',load)}
 },[latest,day,paid,compact,devs,waiting])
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
 const label=devs?'Ask the Devs':paid?'Lightchain Intelligence · last 24 hours':'Free Guide archive'
 return <section className="panel public-history">
   <header className="history-head"><span className="eyebrow">LIGHTCHAIN INTELLIGENCE</span>
   {latest?<h2>{label}</h2>:<h1>{label}</h1>}
   <button type="button" disabled={status==='loading'} onClick={()=>window.dispatchEvent(new Event('guide-public-answer'))}>↻ Refresh</button>
   </header>
   <nav className="history-tabs"  aria-label="Public answers">
     <a href="#dev-answers" aria-current={devs?'page':undefined}>Ask the Devs</a>
     <a href="#answers" aria-current={!paid&&!devs?'page':undefined}>Free Guide</a>
     <a href="#chatbot-answers" aria-current={paid?'page':undefined}>Sponsored · 24h</a>

   </nav>
   <p>{devs?'Public project questions and replies, including those still awaiting an answer.':paid?'Each answer expires 24 hours after posting.':'Free questions and answers stay public permanently.'}</p>
   {devs&&<div>
     <button className="secondary-link" aria-pressed={waiting} onClick={()=>{setRows([]);setCursor(null);setShared(null);setWaiting(v=>!v)}}>
       {waiting?'Show all discussions':'Show unanswered questions'}
     </button>
     <p>Share a question with the project team. Verified responders can let Lightchain Intelligence cite their published reply.</p>
   </div>}
   {rows.map((r,i)=><article key={r.date+'-'+i+'-'+r.question} style={{borderBottom:'1px solid #384361',paddingBlock:14}}>
     <small>{r.kind} · {new Date(r.date).toLocaleString()}</small>
     <details open={!latest||i===0}>
     <summary style={{cursor:'pointer',fontWeight:700,paddingBlock:10}}>{r.question}</summary>
     <div style={{whiteSpace:'pre-wrap'}}>{r.answer||'Awaiting a reply'}</div>
     {devs&&<a href={'#project/'+r.project+'/qa/'+r.id}>Open project discussion →</a>}
     {devs&&!r.answer&&<div className="guide-choice">
       <button type="button" onClick={()=>share(r)}>Copy question link</button>
       {shared?.id===r.id&&(shared.url?<input aria-label="Question link" readOnly onFocus={e=>e.target.select()} value={shared.url}/>:<small role="status">Link copied</small>)}
     </div>}
     {r.links?.map(link=><p key={link.n}><a href={link.url} target="_blank" rel="noopener noreferrer">[{link.n}] {link.name} · {link.label} ↗</a></p>)}
     {r.jobId&&<small>Job ID <code>{r.jobId}</code></small>}
     </details>
   </article>)}
   {status==='ready'&&!rows.length&&<p>{devs&&waiting?'No questions are waiting for replies.':devs||paid?'No public answers yet.':'No published free questions yet. Ask Free Light Guide to start the archive.'}</p>}
   {status==='loading'&&<p>Loading answers…</p>}
   {status==='error'&&<button onClick={()=>window.dispatchEvent(new Event('guide-public-answer'))}>Retry loading answers</button>}
   <div className="guide-choice">
     {devs?<a className="secondary-link" href="#explore">Choose a dApp →</a>:<a className="secondary-link" href={latest?(paid?'#chatbot-answers':'#answers'):(paid?'#chatbot':'#guide')}>{latest?'Open full answers →':'Ask a question →'}</a>}
     {cursor&&status==='ready'&&<button onClick={()=>window.dispatchEvent(new CustomEvent('guide-public-answer',{detail:{cursor,paid,devs}}))}>Older answers</button>}
   </div>
 </section>
}
