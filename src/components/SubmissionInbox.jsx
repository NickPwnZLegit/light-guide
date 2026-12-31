import React,{useState,useEffect} from 'react'
import {useWallet} from './WalletContext'
import {signIn} from './guideWallet'
import ReviewerPortal from './ReviewerPortal'

export default function SubmissionInbox({manage}){
 const {connection,session,setSession}=useWallet()
 const [busy,setBusy]=useState(false),[error,setError]=useState('')
 const [owner,setOwner]=useState(false)
 useEffect(()=>{
   if(!session)return
   let alive=true
   fetch('/api/submissions?status=owner',{cache:'no-store',headers:{authorization:'Bearer '+session.token}})
     .then(async response=>{
       if(!response.ok)throw Error('Administrator inbox unavailable. Verify the designated wallet or check the review configuration.')
       const data=await response.json()
       if(alive)setOwner(data.owner===true)
     }).catch(e=>{if(alive)setError(e.message)})
   return ()=>{alive=false}
 },[session])
 async function unlock(){
   setBusy(true);setError('')
   try{setSession(await signIn(connection))}
   catch{setError('Verification failed. Use the approved administrator wallet and sign the login message.')}
   finally{setBusy(false)}
 }
 return <section className="journey-panel" style={{overflowWrap:'anywhere'}}>
   {!session?<details><summary>Administrator access</summary>
    <p>Sign a separate login message to review private submissions. No payment is requested.</p>
    <button disabled={busy} onClick={unlock}>{busy?'Verifying…':'Verify administrator wallet'}</button>
   </details>:owner?<><h2>Administrator · Private inbox</h2>
     <div className="journey-tabs">
       <a href="#learning/review">Knowledge suggestions</a>
       <button onClick={manage}>Community reports</button>
       <button onClick={()=>setSession(null)}>Lock inbox</button>
     </div>
     <ReviewerPortal ownerToken={session.token}/>
   </>:!error?<p>Checking administrator access…</p>:<button onClick={()=>setSession(null)}>Sign out of admin</button>}
   {error&&<p role="alert">{error}</p>}
 </section>
}
