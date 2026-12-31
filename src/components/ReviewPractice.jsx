import {notice} from './DemoDesk'
import React,{useState,useEffect} from 'react'
import {samples,steps,advance} from '../data/reviewDemo'
const labels={
 draft:'Sample application',inbox:'Administrator review',revision:'Changes requested',
 team:'Awaiting independent review',eligible:'Both sample checks passed',
 preview:'Listing preview only',declined:'Declined in simulation'
}
export function PracticeSteps({item,update,sample}){
 const {stage='draft',history=[]}=item
 function move(action){
   update({stage:advance(stage,action),history:[...history,action]})
 }
 return <>
   <strong role="status">{labels[stage]}</strong>
   {stage==='team'&&<p>Try a hypothetical reviewer response. This does not represent a decision by Lunar or Lightchain.</p>}
   {stage==='revision'&&<p>The sample applicant supplied a revised description and deployment reference. Resubmitting requires a fresh review.</p>}
   {stage==='preview'&&<article className="journey-panel"><small>FICTIONAL · UNPUBLISHED</small><h3>{sample.name}</h3><span>{sample.topic} · {sample.network}</span><p>{sample.description}</p></article>}
   <div className="journey-tabs">
    {Object.keys(steps[stage]).map(action=><button type="button" key={action} onClick={()=>move(action)}>{action}</button>)}
    {history.length>0&&<button type="button" onClick={()=>update({stage:'draft',history:[],note:''})}>Reset sample</button>}
   </div>
   {history.length>0&&<details><summary>Practice log · {history.length}</summary><ol>{history.map((action,i)=><li key={i}>{action}</li>)}</ol></details>}
 </>
}
export default function ReviewPractice(){
 const [enabled,setEnabled]=useState(null)
 const [item,setItem]=useState({})
 useEffect(()=>{
   const controller=new AbortController()
   fetch('/api/submissions?status=demo',{signal:controller.signal,cache:'no-store'})
    .then(r=>r.json()).then(data=>setEnabled(data.demo===true)).catch(()=>setEnabled(false))
   return ()=>controller.abort()
 },[])
 const sample=samples[0]
 return <main className="page-wrap journey-page"><section className="journey-panel">
   <span className="eyebrow">LIGHT GUIDE · V9.2</span>
   <h1>Project review walkthrough</h1>
   {enabled===null?<p>Checking preview…</p>:!enabled?<p>This exercise is only available on the review preview.</p>:<>
   <p><strong>{notice}</strong></p>
   <a href="#submit-project">Send a demo to the private inbox →</a>
   <p>Practice every step with one fictional application. No wallet, payment or live submission. Your choices stay on this page.</p>
   <h2>{sample.name}</h2><p>{sample.description}</p>
   <PracticeSteps item={item} update={change=>setItem(old=>({...old,...change}))} sample={sample}/>
   <a href="#journey/profile">Wallet profile →</a>
   <a href="#dev-answers">Browse project questions →</a>
   </>}
 </section></main>
}
