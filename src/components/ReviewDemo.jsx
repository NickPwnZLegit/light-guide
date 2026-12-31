import {Desk,unlockDemo} from './DemoDesk'
import {PracticeSteps} from './ReviewPractice'
import React,{useEffect,useState} from 'react'
import {demoWallet,samples} from '../data/reviewDemo'

export default function ReviewDemo({connection,children}){
 const [preview,setPreview]=useState(null)
 const [token,setToken]=useState(null)
 const [state,setState]=useState('locked')
 const [reviews,setReviews]=useState({})
 const [index,select]=useState(0)
 useEffect(()=>{
   const controller=new AbortController()
   fetch('/api/submissions?status=demo',{signal:controller.signal,cache:'no-store'})
    .then(r=>r.json()).then(data=>setPreview(data.demo===true))
    .catch(()=>{if(!controller.signal.aborted)setPreview(false)})
   return ()=>controller.abort()
 },[])
 useEffect(()=>{
   if(state!=='open')return
   const t=setTimeout(()=>{setToken(null);setState('locked');setReviews({})},900000)
   return ()=>clearTimeout(t)
 },[state])
 if(preview===null)return null
 if(!preview)return children
 if(!demoWallet(connection.address))return <small>Practice inbox unavailable for this wallet.</small>
 async function unlock(){
   setState('signing')
   try{setToken(await unlockDemo(connection));setState('open')}
   catch{setState('failed')}
 }
 const sample=samples[index],item=reviews[index]||{}
 const update=change=>setReviews(old=>({...old,[index]:{...old[index],...change}}))
 return <section className="journey-panel">
   <span className="eyebrow">Administrator · Demo only</span>
   <h2>Project submissions</h2>
   <p>Your private inbox is separate from Lunar. Your signature opens it for 15 minutes. Closing clears local reports, not stored demo applications.</p>
   {state!=='open'?<>
     <button disabled={state==='signing'} onClick={unlock}>{state==='signing'?'Check your wallet…':'Sign to open demo submissions'}</button>
     {state==='failed'&&<p role="alert">Could not verify the demo signature. Check the selected wallet and retry.</p>}
   </>:<>
     <button onClick={()=>{setToken(null);setReviews({});setState("locked")}}>Lock inbox</button>
     <Desk token={token}/>
     <h3>Practice with fictional samples</h3>
     <p>{samples.filter((_,i)=>(reviews[i]?.stage||'inbox')==='inbox').length} awaiting your review · {samples.length} samples</p>
     <nav className="journey-tabs" aria-label="Sample applications">
       {samples.map((s,i)=><button key={s.name} aria-pressed={i===index} onClick={()=>select(i)}>{s.name}</button>)}
     </nav>
     <h3>{sample.name}</h3><small>{sample.topic} · {sample.network}</small>
     <p>{sample.description}</p>
     <label>Private practice note<textarea rows={3} maxLength={1000} value={item.note||''} onChange={e=>update({note:e.target.value})}/></label>
     <PracticeSteps item={{stage:'inbox',...item}} update={update} sample={sample}/>
     <p>Practice only · No actual team approval recorded</p>
     <button onClick={()=>{setToken(null);setReviews({});select(0);setState('locked')}}>Clear and lock</button>
   </>}
 </section>
}
