import useChatDay from './useChatDay'
import React,{useEffect,useState} from 'react'

export default function PublicChat({latest=false}){
 const day=useChatDay()
 const [rows,setRows]=useState([]),[cursor,setCursor]=useState(null)
 const [status,setStatus]=useState('loading')
 useEffect(()=>{
   let controller
   async function load(event){
     controller?.abort()
     controller=new AbortController()
     const {signal}=controller
     const page=event?.detail
     setStatus('loading')
     try{
       const url='/api/questions?chat=public'+(latest?'&latest=1':page?'&cursor='+encodeURIComponent(page):'')
       const res=await fetch(url,{signal})
       if(!res.ok)throw Error()
       const data=await res.json()
       if(!Array.isArray(data.rows))throw Error()
       setRows(old=>page?[...old,...data.rows]:data.rows)
       setCursor(data.cursor)
       setStatus('ready')
     }catch{if(!signal.aborted)setStatus('error')}
   }
   setRows([]);setCursor(null);load()
   window.addEventListener('guide-public-answer',load)
   return ()=>{controller?.abort();window.removeEventListener('guide-public-answer',load)}
 },[latest,day])
 return <section className="panel" style={{marginBlock:16,padding:18,overflowWrap:'anywhere'}}>
   <span className="eyebrow">{latest?'LATEST PUBLIC Q&A':'LIGHTCHAIN INTELLIGENCE'}</span>
   {!latest&&<h1>Today’s public questions & answers</h1>}
   <p>Clears daily at midnight UTC.</p>
   {rows.map((r,i)=><article key={r.date+'-'+i} style={{borderBottom:'1px solid #384361',paddingBlock:14}}>
     <small>{r.kind} · {new Date(r.date).toLocaleString()}</small>
     <h3>{r.question}</h3>
     <div style={{whiteSpace:'pre-wrap',maxHeight:latest?180:undefined,overflow:'auto'}}>{r.answer}</div>
     {r.links?.map(link=><p key={link.n}><a href={link.url} target="_blank" rel="noopener noreferrer">[{link.n}] {link.name} · {link.label} ↗</a></p>)}
     {r.jobId&&<small>Job ID <code>{r.jobId}</code></small>}
   </article>)}
   {status==='ready'&&!rows.length&&<p>No public answers yet.</p>}
   {status==='loading'&&<p>Loading answers…</p>}
   {status==='error'&&<button onClick={()=>window.dispatchEvent(new Event('guide-public-answer'))}>Retry loading answers</button>}
   <div className="guide-choice">
     <a className="secondary-link" href={latest?'#answers':'#ask-guide'}>{latest?'Today’s public answers →':'Ask a question →'}</a>
     {!latest&&cursor&&status==='ready'&&<button onClick={()=>window.dispatchEvent(new CustomEvent('guide-public-answer',{detail:cursor}))}>Older answers</button>}
   </div>
 </section>
}
