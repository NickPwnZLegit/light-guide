import React,{useState,useEffect} from 'react'
import {hexlify,toUtf8Bytes} from 'ethers'
import {useWallet} from './WalletContext'
import {signIn} from './guideWallet'

export const notice='Demo only. These projects are not approved by Lightchain. Submissions and documents go only to the Light Guide demo inbox. They will not be published, sent to Lunar or carried over into any Lunar submission.'
async function api(action,token,body,method=body?'POST':'GET'){
 const res=await fetch('/api/submissions?demo='+action,{method,cache:'no-store',headers:{...(token?{Authorization:'Bearer '+token}:{}),'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined})
 const data=await res.json()
 if(!res.ok)throw Error(data.error||'Request failed.')
 return data
}
export async function unlockDemo(connection){
 const {challenge,message}=await api('login',null,{address:connection.address})
 const signature=await connection.wallet.request({method:'personal_sign',params:[hexlify(toUtf8Bytes(message)),connection.address]})
 return (await api('login',null,{challenge,signature})).token
}
async function fileData(file){
 const data=await new Promise((resolve,reject)=>{
   const reader=new FileReader()
   reader.onload=()=>resolve(reader.result.split(',')[1])
   reader.onerror=()=>reject(Error('Cannot read file.'))
   reader.readAsDataURL(file)
 })
 return {name:file.name,type:file.type,data}
}
export function DemoForm(){
 const {connection,openWallet,freeSession,setFreeSession}=useWallet()
 const [busy,setBusy]=useState(false),[message,say]=useState('')
 async function submit(event){
   event.preventDefault()
   const form=event.currentTarget,fields=new FormData(form)
   setBusy(true);say('')
   try{
     const files=fields.getAll('files')
     if(files.length>5||files.reduce((s,f)=>s+f.size,0)>2097152)throw Error('Select up to five documents totaling 2 MB or less.')
     const auth=freeSession?.address===connection.address?freeSession:await signIn(connection,'free')
     setFreeSession(auth)
     await api('submit',auth.token,{name:fields.get('name'),network:fields.get('network'),description:fields.get('description'),files:await Promise.all(files.map(fileData)),consent:fields.has('consent')})
     form.reset();say('Received in the private demo inbox. No Lunar application was created.')
   }catch(e){say(e.message)}finally{setBusy(false)}
 }
 return <main className="page-wrap journey-page"><section className="journey-panel">
  <span className="eyebrow">LIGHT GUIDE · DEMO ONLY</span><h1>Submit a demo project</h1>
  <p><strong>{notice}</strong></p>
  <p>One submission per verified wallet per UTC day. Use authorized, non-sensitive material only. No personal information, credentials or wallet secrets.</p>
  <form className="journey-panel" onSubmit={submit}>
    <label>Project name<input required name="name" maxLength={100}/></label>
    <label>Network<select name="network"><option>Mainnet</option><option>Testnet</option></select></label>
    <label>What does it do? How can we test it?<textarea required name="description" rows={4} maxLength={2000}/></label>
    <label>Evidence · 1–5 files, 2 MB total<input type="file" required multiple name="files" accept=".txt,.pdf,.jpg,.jpeg,.png,.webp" style={{maxWidth:'100%'}}/></label>
    <small>UTF-8 text, PDF up to 25 pages, JPG, PNG or WebP up to 12 megapixels. English OCR may miss details.</small>
    <label><input type="checkbox" name="consent" required style={{width:'auto'}}/> I agree to private storage until the demo owner removes my files and to local document review on the owner’s device.</label>
    {connection?<button type="submit" disabled={busy}>{busy?'Sending…':'Send to demo inbox'}</button>:<button type="button" onClick={()=>openWallet()}>Connect wallet</button>}
    <p role="status">{message}</p>
  </form>
  <a href="#review-demo">Try the fictional walkthrough instead →</a>
 </section></main>
}
export function Desk({token}){
 const [rows,setRows]=useState([]),[cursor,setCursor]=useState(null),[item,setItem]=useState(null)
 const [report,setReport]=useState(''),[error,say]=useState(''),[busy,setBusy]=useState(false)
 async function run(fn){
   setBusy(true);say('')
   try{await fn()}catch(e){say(e.message)}finally{setBusy(false)}
 }
 async function load(after){
   const page=await api('list'+(after?'&cursor='+encodeURIComponent(after):''),token)
   setRows(old=>after?[...old,...page.rows]:page.rows)
   setCursor(page.cursor)
 }
 useEffect(()=>{run(()=>load())},[token])
 async function open(id){
   setItem(null);setReport('')
   const record=await api('item&id='+id,token)
   setItem(record)
   const {analyze}=await import('../data/extractDocs')
   setReport(await analyze(record))
 }
 async function decide(status){
   if(status==='Remove'&&!window.confirm('Permanently remove this demo application and its documents?'))return
   await api('item&id='+item.id,token,{status},'PATCH')
   setItem(null);setReport('');await load()
 }
 function save(){
   const url=URL.createObjectURL(new Blob([report],{type:'text/plain'}))
   const a=document.createElement('a');a.href=url;a.download='Lightchain-Intelligence-report.txt';a.click()
   setTimeout(()=>URL.revokeObjectURL(url),2000)
 }
 return <section className="journey-panel">
   <h3>Private demo submissions</h3>
   <p>Open a submission to run Lightchain Intelligence on this device. Decisions stay in the demo inbox.</p>
   <button disabled={busy} onClick={()=>run(()=>load())}>Refresh inbox</button>
   {rows.map(r=><button key={r.id} disabled={busy} onClick={()=>run(()=>open(r.id))}>{r.name} · {r.count} files · {r.status} · {r.date.slice(0,10)}</button>)}
   {cursor&&<button disabled={busy} onClick={()=>run(()=>load(cursor))}>More submissions</button>}
   {!rows.length&&!busy&&!error&&!cursor&&<p>No demo applications yet.</p>}
   {busy&&<p role="status">Working locally or refreshing the private inbox…</p>}
   {error&&<p role="alert">{error}</p>}
   {item&&<article style={{overflowWrap:'anywhere'}}>
     <h3>{item.name}</h3><p>{item.description}</p>
     {item.files.map((f,i)=><p key={i}><a download={f.name} href={'data:'+f.type+';base64,'+f.data}>Download {f.name}</a></p>)}
     <p style={{whiteSpace:'pre-wrap'}}>{report}</p>
     {report&&<button onClick={save}>Save private report</button>}
     <div className="journey-tabs">{['Reviewed','Needs changes','Declined','Remove'].map(v=><button key={v} disabled={busy} onClick={()=>run(()=>decide(v))}>{v}</button>)}</div>
   </article>}
 </section>
}
