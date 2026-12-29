import AskGuide from './AskGuide'
import React,{useState,useEffect} from 'react'
import {useWallet} from './WalletContext'
import {readLocal,writeLocal} from './Finance'
import {message} from '../data/forge'
import {validQuestion,wordCount} from '../data/questions'
import './forge.css'

async function request(action,params={}){
 const res=await fetch(action==='forge-feed'?'/api/questions?forge=feed':'/api/questions',
 action==='forge-feed'?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...params})})
 const data=await res.json()
 if(!res.ok)throw Error(data.error||'Forge unavailable.')
 return data
}
function Composer({token,question='',onSave}){
 const {connection,openWallet}=useWallet()
 const [draft,set]=useState(''),[learn,allow]=useState(false),[busy,lock]=useState(false),[error,warn]=useState('')
 async function publish(){
  lock(true);warn('')
  try{
   const {wallet,address}=connection
   const body={token,question,learn,wallet:address.toLowerCase(),text:draft.trim(),issued:Date.now()}
   const payload=new TextEncoder().encode(message(location.origin,body))
   const hex='0x'+Array.from(payload,b=>b.toString(16).padStart(2,'0')).join('')
   const signature=await wallet.request({method:'personal_sign',params:[hex,address]})
   if((await wallet.request({method:'eth_accounts'}))[0]?.toLowerCase()!==body.wallet)throw Error('Wallet changed. Reconnect.')
   onSave(await request('forge-post',{...body,signature}))
   set('');allow(false)
  }catch(e){warn(e.message)}finally{lock(false)}
 }
 if(!connection)return <button onClick={openWallet}>Connect wallet to ask</button>
 return <div>
  <textarea disabled={busy} rows={3} maxLength={2500} aria-label={question?'Creator answer':'Public question'} placeholder={question?'Write your public reply':'Ask the creator a public question…'} value={draft} onChange={e=>set(e.target.value)}/>
  {question&&<label><input type="checkbox" checked={learn} disabled={busy} onChange={e=>allow(e.target.checked)}/> Allow Intelligence to cite this public reply and send it to Lightchain Mainnet AI</label>}
  <div className="forge-row"><small>{wordCount(draft)} / 250 words</small>
  <button disabled={busy||!validQuestion(draft)} onClick={publish}>{busy?'Pending…':question?'Sign & answer · Free':'Sign & ask · Free'}</button></div>
  <div role="alert">{error}</div>
 </div>
}
function Thread({coin}){
 const {connection}=useWallet(),wallet=connection?.address.toLowerCase(),{token,creator}=coin
 const [rows,save]=useState(null),[stats,update]=useState(null),[error,warn]=useState(''),[filter,search]=useState('')
 useEffect(()=>{
  let current=true
  request('forge-list',{token}).then(r=>current&&save(r)).catch(e=>current&&warn(e.message))
  request('forge-details',{token,wallet}).then(r=>current&&update(r)).catch(()=>current&&update({}))
  return ()=>{current=false}
 },[token,wallet])
 const [showIntelligence,setIntelligence]=useState(false)
 const matches=rows?.filter(r=>r.reply?.learn&&filter.trim()&&filter.toLowerCase().trim().split(/\s+/).some(w=>w.length>2&&(r.text+' '+r.reply.text).toLowerCase().includes(w)))
 return <section>
  <p>Launch wallet <a href={'https://lightscan.app/address/'+creator} target="_blank" rel="noreferrer">{creator}</a></p>
  {stats&&<p>{stats.name} {stats.symbol} · {stats.progress!=null?(stats.graduated?'Graduated':stats.progress+'% to graduation'):'Progress unavailable'}{wallet&&' · LightVault balance '+(stats.balance??'unavailable')}</p>}
  {(stats?.graduated??coin.graduated)&&stats&&(stats.market?<p>Pool reserves · {stats.market.lcai} WLCAI and {stats.market.tokens} tokens<br/>Reserve ratio · {stats.market.price} WLCAI per token · <a target="_blank" rel="noreferrer" href={'https://lightscan.app/address/'+stats.market.pair}>Check pool</a></p>:<p>Pool data unavailable</p>)}
  {stats?.curvePrice!=null&&<p>Curve spot price · {stats.curvePrice} LCAI per token · {stats.raised} LCAI raised</p>}
  {stats?.creatorMetadata&&<details><summary>Creator-supplied token description</summary><p>{stats.creatorMetadata}</p><small>Public metadata · claims are not independently verified.</small></details>}
  <p>{(stats?.graduated??coin.graduated)?'Graduated tokens have moved to a DEX pool. Reserve ratios can differ from trade quotes.':'On the bonding curve, purchases and sales change the quoted price. Graduation moves liquidity to a DEX pool.'} <a href="https://filament.exchange/forge/guide" target="_blank" rel="noreferrer">Learn more ↗</a></p>
  <h3>Ask the Creator</h3>
  <p>Public thread · Only the launch wallet can answer. Keep personal details private.</p>
  {error&&<p role="alert">{error}</p>}
  {rows&&<>
   <Composer token={token} onSave={save}/>
   {rows.some(r=>r.reply?.learn)&&<details><summary>Lightchain Intelligence · Find creator answers</summary>
    <input type="search" placeholder="Search this token’s approved replies" value={filter} onChange={e=>search(e.target.value)}/>
    {matches.map(r=><p key={r.id}>Creator statement · {r.reply.text}</p>)}{filter&&!matches.length&&'No matching creator statement.'}</details>}
   {!rows.length&&<p>No questions yet.</p>}
   {rows.map(r=><article key={r.id}><small>{new Date(r.created).toLocaleDateString()}</small><p>{r.text}</p>
    {r.reply?<><strong>Signed creator reply</strong><p>{r.reply.text}</p></>:creator===wallet?<Composer token={token} question={r.id} onSave={save}/>:<small>Awaiting reply</small>}</article>)}
  </>}
  <button onClick={()=>setIntelligence(v=>!v)} aria-expanded={showIntelligence}>{showIntelligence?'Close Intelligence':'Ask Intelligence about this token'}</button>
  {showIntelligence&&<AskGuide project={{id:'forge:'+token,name:coin.name||coin.symbol||token}} onOpen={p=>{location.hash=p.route||'forge/'+token}}/>}
 </section>
}
function useForgeFeed(){
 const [feed,set]=useState(null),[error,warn]=useState('')
 const [version,reload]=useState(0)
 useEffect(()=>{
  let current=true
  function refresh(){request('forge-feed').then(f=>{if(current){set(f);warn('')}}).catch(()=>current&&warn('Unable to refresh Forge listings. Check Filament for current status.'))}
  refresh();const timer=setInterval(refresh,90000)
  return ()=>{current=false;clearInterval(timer)}
 },[version])
 return {feed,error,version,retry:()=>{warn('');reload(v=>v+1)}}
}

const stages=[['launched','Launched',false],['graduated','Graduated',true]]
export function ForgePreview(){
 const {feed,error,retry}=useForgeFeed()
 return <section aria-label="Filament Forge" className="forge-preview">
   <h2><a href="#forge" style={{display:"flex",justifyContent:"space-between",alignItems:"center",minHeight:48,font:"inherit"}}>Filament Forge <small>All tokens →</small></a></h2>
   {error&&<p role="alert">{feed?'Showing the last available snapshot. ':''}{error} <button onClick={retry}>Retry</button></p>}
   {!feed&&!error&&<p role="status">Loading Mainnet tokens…</p>}
   {feed&&<div className="forge-columns">{stages.map(([key,title,graduated])=>{
     const group=feed.coins.filter(c=>c.graduated===graduated).sort((a,b)=>graduated?b.graduationBlock-a.graduationBlock:b.block-a.block)
     return <section key={key}>
       <a className="forge-stage" href={'#forge/'+key} aria-label={'Browse '+group.length+' '+title.toLowerCase()+' tokens'}>
         Recent {title==='Launched'?'launches':'graduations'} <span aria-hidden="true">›</span>
       </a>
       {group.slice(0,2).map(c=><a className="forge-coin" key={c.token} href={'#forge/'+c.token}
         aria-label={(c.name||c.symbol||'Token')+' '+c.token+' details and creator questions'}>
         <strong>{c.name||c.symbol||'Unnamed token'}</strong>
         <small>{c.symbol&&'$'+c.symbol.replace(/^\$/,'')+' · '}{c.token.slice(0,6)}…{c.token.slice(-4)}</small>
       </a>)}
       {!group.length&&<p>No tokens in this stage.</p>}
     </section>
   })}</div>}
 </section>
}

export default function Forge({selectedToken=''}){
 const {connection}=useWallet(),wallet=connection?.address.toLowerCase()
 const key='forge-watch-'+(wallet||'guest')
 const [watch,setWatch]=useState(()=>readLocal(key,{}))
 const stage=stages.find(([key])=>key===selectedToken)
 const token=stage?'':selectedToken.toLowerCase()
 const [filter,choose]=useState(stage?.[1]||'All'),[query,search]=useState(token),[active,open]=useState(token)
 const {feed,error,version,retry}=useForgeFeed()
 const coins=feed?.coins||[]
 function inStage(c,f){
  if(f==='Watching')return watch[c.token]!=null
  if(f==='My launches')return wallet===c.creator
  if(f==='Graduated')return c.graduated
  if(f==='Launched')return !c.graduated
  return true
 }
 const visible=coins.filter(c=>inStage(c,filter)&&[c.name,c.symbol,c.token,c.creator].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
 function toggle(c){
  const next={...watch}
  if(next[c.token]!=null)delete next[c.token];else next[c.token]=c.graduated
  setWatch(next);writeLocal(key,next)
 }
 return <main className="page-wrap standalone-page"><section className="forge9">
  <span className="eyebrow">TOKEN DISCOVERY · LIGHTCHAIN MAINNET</span>
  <h1>Filament Forge</h1>
   <details><summary>How does graduation work?</summary>
     <p>Launched tokens trade on a bonding curve. Buying and selling change the curve’s quoted price. When the allocation sells out, liquidity moves to a Filament DEX pool. Graduation describes the token’s stage and does not establish safety.</p>
     <a href="https://filament.exchange/forge/guide" target="_blank" rel="noreferrer">Filament guide ↗</a>
   </details>

  <p>Anyone can launch a token. Check the contract before interacting. Trading takes place on Filament.</p>
  <div className="forge-row"><a href="https://filament.exchange/forge" target="_blank" rel="noreferrer">Participate on Filament ↗</a><a href="#lightvault">LightVault</a>
  <button onClick={retry}>Refresh</button></div>
  {token&&<a href="#forge">← Browse all tokens</a>}
  <input type="search" aria-label="Search tokens"  placeholder="Name, symbol, contract or creator" value={query} onChange={e=>search(e.target.value)}/>
  <div className="forge-row">{['All','Launched','Graduated','Watching',...(wallet?['My launches']:[])].map(f=>
    <button key={f} aria-pressed={filter===f} onClick={()=>{if(token&&query===token)search('');choose(f)}}>
      {f}{feed&&' · '+coins.filter(c=>inStage(c,f)).length}
    </button>)}
  </div>
  <p role="status">{error||(!feed?'Checking Forge…':visible.length+' matches · Block '+feed.block.toLocaleString()+' · '+new Date(feed.checked).toLocaleTimeString())}</p>
  {feed&&!visible.length&&<p>{filter==='Watching'&&!query?'Choose Watch on a token to save it here.':'No matching tokens.'} <button onClick={()=>{choose('All');search('')}}>Show all</button></p>}
  {coins.filter(c=>c.graduated&&watch[c.token]===false).map(c=><p key={c.token}>Graduated since you followed · {c.symbol||c.token}</p>)}
  {visible.map(c=><article key={c.token}>
   <div className="forge-row"><h2>{c.name||c.symbol||'Forge token'} {c.symbol&&'· $'+c.symbol.replace(/^\$/,'')}</h2><strong>{c.graduated?'Graduated':'On curve'}</strong></div>
   <a href={'https://lightscan.app/token/'+c.token} target="_blank" rel="noreferrer">{c.token}</a>
   <div className="forge-row"><button aria-expanded={active===c.token} onClick={()=>open(active===c.token?'':c.token)}>{active===c.token?'Close':'Details & creator Q&A'}</button>
   <button aria-pressed={watch[c.token]!=null} onClick={()=>toggle(c)}>{watch[c.token]!=null?'Watching':'Watch'}</button>
   <button onClick={()=>{choose('All');search(c.creator)}}>Creator launches</button></div>
   {active===c.token&&<Thread key={version} coin={c}/>}
  </article>)}
 </section></main>
}
