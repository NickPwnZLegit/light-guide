import React,{useState,useEffect} from 'react'
import {LockKeyhole,Sparkles} from 'lucide-react'
import {projects,donationProjects,allowsDonationPreview} from '../data/projects'
import {useWallet} from './WalletContext'
import {scenario,services,display,buckets,quote,amount} from '../data/finance'
export function readLocal(key,fallback){
 try{return JSON.parse(localStorage.getItem('lg8:'+key))??fallback}catch{return fallback}
}
export function writeLocal(key,value){try{localStorage.setItem('lg8:'+key,JSON.stringify(value))}catch{}}
const views={services:'Payments',give:'Donations',earn:'Learn & earn',stake:'Staking',trade:'Markets',history:'Activity'}
const fmt=n=>n.toLocaleString('en-US',{maximumSignificantDigits:7})
export default function Finance({view='services'}){
 const target=view==='give'?location.hash.split('/')[2]:null
 const redirect=target&&!allowsDonationPreview(target)
 useEffect(()=>{
  if(redirect)location.replace(projects.some(p=>p.id===target)?'#project/'+target:'#explore')
 },[redirect,target])
 if(redirect)return null
 return <FinancePanel view={view}/>
}
function FinancePanel({view}){
 const {connection,chain,openWallet}=useWallet()
 const page=Object.hasOwn(views,view)?view:'services'
 const [service,setService]=useState(page==='earn'?'campaign':'chat')
 const [value,setValue]=useState(page==='earn'?'1000':page==='services'?'0.00001':'10')
 const [count,setCount]=useState('100'),[term,setTerm]=useState(30),[developer,toggle]=useState(false)
 const key='history-'+(connection?.address||'guest')
 const [saved,setHistory]=useState(()=>readLocal(key,[]))
 const history=saved.filter(h=>!h.label?.startsWith('Donation preview · ')||
   donationProjects.some(p=>h.label.startsWith('Donation preview · '+p.name+' · ')))
 let preview,issue
 try{preview=scenario(service,value,Number(count))}catch(e){issue=e.message}
 const campaign=['campaign','bounty'].includes(service)
 function save(label){
  const updated=[{label,date:Date.now()},...saved].slice(0,30)
  setHistory(updated);writeLocal(key,updated)
 }
 return <section className="lg6 finance">
 <small>LIGHT GUIDE / FINANCE</small><h1>Light Finance</h1>
 <p className="lock8"><LockKeyhole size={18}/> Simulation only · Payments, staking and trading are not active.</p>
 <p>The program covers repository transfer to the DAO only. Approval and operation of financial services require a separate agreement with the Lightchain team.</p>
 <nav>{Object.entries(views).map(([id,title])=><a key={id} aria-current={page===id?'page':undefined} href={'#finance/'+id}>{title}</a>)}</nav>
 <div className="financeBar"><button onClick={()=>openWallet()}>{connection?connection.address.slice(0,6)+'…'+connection.address.slice(-4)+' · Chain '+(chain||'…')+' · Balances':'Connect wallet'}</button>
 <button onClick={()=>window.dispatchEvent(new Event('lg-assist'))}><Sparkles size={16}/> Ask Lightchain Intelligence</button></div>
 {['services','earn'].includes(page)&&<div className="lg-grid"><article><h2>{page==='earn'?'Sponsor a challenge':'Plan a payment'}</h2>
 <label>Service<select value={service} onChange={e=>{setService(e.target.value);setValue(({chat:'0.00001',dev:'0.0001',campaign:'1000',bounty:'1000'})[e.target.value]||'1')}}>{Object.entries(services).filter(([k])=>page!=='earn'||['campaign','bounty'].includes(k)).map(([k,s])=><option key={k} value={k}>{s}</option>)}</select></label>
 <label>Example amount in LCAI<input type="text" inputMode="decimal" value={value} onChange={e=>setValue(e.target.value)}/></label>
 {campaign&&<label>Approved recipients<input type="text" inputMode="numeric" value={count} onChange={e=>setCount(e.target.value)}/></label>}
 <p>Choose a hypothetical budget. No approved prices, transfers or automatic renewals.</p>
 {issue?<p role="alert">{issue}</p>:<><h3>{display(preview.total)} LCAI total</h3>
 {campaign&&<p>Each recipient gets {display(preview.each)} LCAI in this example. Rounding remainder of {display(preview.remainder)} returns to the sponsor after expiry.</p>}
 {service==='tip'&&<p>The entire simulated tip goes to the recipient.</p>}
 <button onClick={()=>save(services[service]+' · '+display(preview.total)+' LCAI')}>Save example</button></>}</article>
 <article><small>PROPOSED ALLOCATION</small><h2>{preview?display(preview.fee):'—'} LCAI</h2><p>{campaign?'10% example campaign fee':'Service fee'} · Gas excluded</p>
 {preview&&buckets.map((b,i)=><div key={b} className="line8"><span>{b} · {[40,25,15,15,5][i]}%</span><strong>{display(preview.parts[i])}</strong></div>)}
 <p>All allocations are illustrative. The burn reserve holds a share for review. No tokens are burned.</p></article></div>}
 {page==='stake'&&<div className="lg-grid"><article><h2>Explore a lock period</h2>
 <button aria-pressed={!developer} onClick={()=>toggle(false)}>Community</button><button aria-pressed={developer} onClick={()=>toggle(true)}>Developer</button>
 <label>Example LCAI<input type="text" inputMode="decimal" value={value} onChange={e=>setValue(e.target.value)}/></label>
 {[30,90,180,365].map(n=><button key={n} aria-pressed={term===n} onClick={()=>setTerm(n)}>{n} days</button>)}
 <h3>Example release · {new Date(Date.now()+term*86400000).toISOString().slice(0,10)}</h3>
 <p>Proposed benefit · {developer?'Developer analytics and project tools':({30:'Bonus XP opportunities',90:'Profile themes',180:'Intelligence credits',365:'Exclusive badges'})[term]}</p>
 <p>No interest rate or financial return is offered. Principal would be unavailable until expiry.</p>
 {issue?<p>{issue}</p>:<button onClick={()=>save((developer?'Developer':'Community')+' · '+display(amount(value))+' LCAI · '+term+' days')}>Save example</button>}</article>
 <article><h2>Network participation</h2><p>Running a worker or validator requires operating infrastructure. The Guide does not accept deposits or delegate stake.</p><a href="#project/worker-explorer">Explore AI workers</a><a href="https://docs.lightchain.ai/docs/worker-and-model/run-a-worker/mainnet">Worker guide ↗</a><a href="https://docs.lightchain.ai/docs/getting-started/mainnet/become-a-validator">Validator guide ↗</a></article></div>}
 {page==='give'&&<Donations save={save}/>}
 {page==='trade'&&<Markets save={save} walletKey={key}/>}
 {page==='history'&&<>{connection&&<Portfolio address={connection.address}/>}<h2>Saved simulations</h2><p>Stored in this browser for the current wallet or guest. These are examples, separate from on-chain receipts.</p>{history.map((h,i)=><div key={i} className="line8">{h.label}<small>{new Date(h.date).toLocaleString()}</small></div>)}{!history.length&&<p>No saved examples yet.</p>}{connection&&<a href={'https://mainnet.lightscan.app/address/'+connection.address} target="_blank" rel="noreferrer">View actual Mainnet history ↗</a>}</>}
 {history.length>0&&page!=='history'&&<p role="status">Last saved · {history[0].label} <a href="#finance/history">View activity</a></p>}
 </section>
}
function Markets({save,walletKey}){
 const [pools,setPools]=useState([]),[info,setInfo]=useState('Loading Mainnet reserves…'),[pair,select]=useState(''),[reverse,flip]=useState(false),[input,edit]=useState('1')
 const key='watch-'+walletKey,[watch,update]=useState(()=>readLocal(key,{})),[limit,setLimit]=useState('')
 async function refresh(){
  try{const r=await fetch('/api/lightchain-pools');const d=await r.json();if(!r.ok||d.chainId!==9200)throw Error()
   setPools(d.pools);setInfo('Mainnet · block '+d.blockNumber+' · '+d.pools.length+' pools returned')
  }catch{setPools([]);setInfo('Reserves unavailable. Try refreshing.')}
 }
 useEffect(()=>{refresh()},[])
 const p=pools.find(x=>x.pair===pair)||pools[0],a=reverse?1:0,b=1-a
 const x=Number(p?.['reserve'+a]),y=Number(p?.['reserve'+b]),symbol=i=>p?.['token'+i].symbol
 const q=quote(x,y,Number(input))
 function track(){const next={...watch,[p.pair]:Number(limit)||0};update(next);writeLocal(key,next)}
 return <><h2>Pool simulator</h2><p>{info}</p><button onClick={refresh}>Refresh reserves</button><a href="#dex-scanner">DEX scanner →</a>
 {p&&<div className="lg-grid"><article><label>Pool<select value={p.pair} onChange={e=>select(e.target.value)}>{pools.map(r=><option key={r.pair} value={r.pair}>{r.token0.symbol} / {r.token1.symbol} · {r.pair.slice(-6)}</option>)}</select></label>
 <small>{p.pair}</small><label>Input · {symbol(a)}<input type="text" inputMode="decimal" value={input} onChange={e=>edit(e.target.value)}/></label><button onClick={()=>flip(!reverse)}>Reverse direction</button>
 {q?<><h3>≈ {fmt(q.out)} {symbol(b)}</h3><p>Pool impact {fmt(q.impact)}% · Assumed fee {fmt(q.fee)} {symbol(a)}</p><button onClick={()=>save(input+' '+symbol(a)+' → '+fmt(q.out)+' '+symbol(b))}>Save simulation</button></>:<p>Enter a positive amount in a pool with usable reserves.</p>}
 <p>Constant-product estimate using rounded reserves and a hypothetical 0.3% fee. Excludes gas and transfer taxes. No executable quote.</p></article>
 <article><h3>Watchlist</h3><label>Alert at or above · {symbol(1)} per {symbol(0)}<input type="text" inputMode="decimal" value={limit} onChange={e=>setLimit(e.target.value)}/></label><button disabled={!!limit&&!(Number(limit)>0&&Number.isFinite(Number(limit)))} onClick={track}>Save to watchlist</button><p>Alerts update when this page loads or you refresh.</p>
 {Object.entries(watch).map(([addr,v])=>{const row=pools.find(r=>r.pair===addr),price=row?Number(row.reserve1)/Number(row.reserve0):NaN;return <div key={addr}>{row?row.token0.symbol+' / '+row.token1.symbol:addr} · {Number.isFinite(price)?fmt(price):'Unavailable'} {v>0&&Number.isFinite(price)&&price>=v?' · Target reached':''}<button onClick={()=>{const next={...watch};delete next[addr];update(next);writeLocal(key,next)}}>Remove</button></div>})}</article></div>}</>
}
function Donations({save}){
 const initial=location.hash.split('/')[2]
 const [project,pick]=useState(donationProjects.find(p=>p.id===initial)?.id||''),[value,setValue]=useState('10'),[status,setStatus]=useState(null)
 useEffect(()=>{
  let current=true
  if(allowsDonationPreview(project))fetch('/api/questions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'donation-status',project})}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(d=>{if(current)setStatus(d)}).catch(()=>{if(current)setStatus({error:true})})
  return ()=>{current=false}
 },[project])
 let total
 try{total=display(amount(value))}catch{}
 const item=donationProjects.find(p=>p.id===project)
 return <div className="lg-grid"><article><h2>Support a project</h2><p>Preview a one-time contribution. Only projects with a verified payout wallet will qualify.</p>
 <label>Project<select value={project} onChange={e=>{pick(e.target.value);setStatus(null)}}><option value="">Choose a project</option>{donationProjects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
 {item&&<><p>{item.summary}</p><small>{!status?'Checking eligibility…':status.error?'Verification unavailable':status.recipient?'Verified payout · '+status.recipient:'No verified payout wallet'}</small></>}
 <label>Example donation in LCAI<input type="text" inputMode="decimal" value={value} onChange={e=>setValue(e.target.value)}/></label>
 {[1,10,50,100].map(n=><button key={n} onClick={()=>setValue(String(n))}>{n} LCAI</button>)}</article>
 <article><small>DONATION PREVIEW</small><h2>{item?.name||'Select a recipient'}</h2>
 <div className="line8">Project receives <strong>{total||'—'} LCAI</strong></div><div className="line8">Guide fee <strong>0 LCAI</strong></div>
 <div className="line8">Network gas <strong>Separate · variable</strong></div><p>Donor total would be {total||'—'} LCAI plus gas. Lightchain protocol rules govern network fees. Project support carries no investment return or promise of tax deductibility.</p>
 <button disabled={!item||!total} onClick={()=>save('Donation preview · '+item.name+' · '+total+' LCAI')}>Save example</button><button disabled>Donate · Closed</button></article></div>
}
function Portfolio({address}){
 const key='lcai-baseline-'+address
 const [current,set]=useState(''),[base,baseline]=useState(()=>readLocal(key,null))
 useEffect(()=>{fetch('/api/lightchain/balances',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({address})}).then(r=>r.json()).then(d=>set(d.mainnet??null)).catch(()=>set(null))},[address])
 return <article><h3>Mainnet balance change</h3>{current==null?'Balance unavailable':current===''?'Checking…':<><p>{current} LCAI</p>{base&&<p>{fmt(Number(current)-Number(base.value))} LCAI since {new Date(base.date).toLocaleString()}. Includes transfers and fees. This is not a profit calculation.</p>}<button onClick={()=>{const record={date:Date.now(),value:current};writeLocal(key,record);baseline(record)}}>Save local comparison balance</button></>}</article>
}
