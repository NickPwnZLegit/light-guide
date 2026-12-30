import {catalog,details,discussion} from './forge.js'
import {rankEvidence} from './knowledge.js'
import {forge} from '../src/data/forge.js'

const guideURL='https://filament.exchange/forge/guide'
const riskURL='https://filament.exchange/disclaimer'
const day=()=>new Date().toISOString().slice(0,10)
const record=(id,name,summary,sourceUrl,extra={})=>({id,name,summary,description:summary,
 deployment:'Lightchain Mainnet · 9200',reviewedAt:day(),sourceUrl,sourceLabel:'Filament public documentation',
 route:'#forge',status:'Documented mechanism',available:[summary],planned:[],...extra})
export const isCurveQuestion=q=>/^(?:(?:how does |what is |explain |describe )(?:the |a )?(?:(?:filament(?: forge)?|forge)(?:'s)? )?bonding curve(?: work)?(?: (?:on|in|for) (?:filament(?: forge)?|forge))?)[?.!]*$/i.test(q.trim())
export function forgeReference(question){
 const notes=[
  'Forge deploys tokens on Lightchain Mainnet. A bonding curve determines the quoted token price from its reserve state. Purchases and sales change that state, so the quote can move in either direction. Before graduation the token cannot be transferred freely; the curve is its trading venue.',
  'Graduation occurs when the curve allocation sells out. The Forge moves liquidity into a Filament DEX pair, and the token becomes transferable. Filament documents burning the resulting LP tokens. This does not guarantee price, value, liquidity for every trade, or safety.',
  'The documented contract interface exposes tokenCount, allTokens, curves, curveStats, pairOf, quoteBuy and quoteSell. The creator wallet is recorded for each token. curveStats reports progress in basis points, price in native LCAI units, and LCAI raised. Graduated pairs expose reserve balances; the reserve ratio is an indicative price before fees or slippage.',
  'Filament is a non-custodial exchange. Wallets sign transactions, and native LCAI pays gas. Forge trade and creation fees are contract parameters; check the current quote and fee before signing. Light Guide provides read-only discovery and creator Q&A; internal trading and paid transactions are disabled.',
  'Creators may describe intended utility, governance, memberships or game functions. A Forge launch by itself does not establish any of these functions. Creator statements and token metadata are claims, while the contract address and public chain reads identify the asset. No listing proves affiliation, audit status, future value or safety.'
 ]
 const q=question.toLowerCase()
 const selected=isCurveQuestion(question)?notes.slice(0,2):/\b(fee|fees|gas|swap|buy|sell|trade|trading)\b/.test(q)?[notes[0],notes[3],notes[4]]:/\b(graduat\w*|liquidity|lp|transfer\w*)\b/.test(q)?[notes[0],notes[1],notes[4]]:/\b(function\w*|contract|technical|abi|progress)\b/.test(q)?[notes[0],notes[2],notes[4]]:notes
 return record('forge:guide','Filament Forge · How it works',selected.join('\n\n'),guideURL,{planned:['Trading within Light Guide is not active.'],relatedSources:['https://filament.exchange/guide',riskURL],reviewedAt:'2026-12-28'})
}
const normalize=s=>String(s||'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()
const contains=(q,n)=>n&&(' '+q+' ').includes(' '+n+' ')
export const tokenCue=q=>/\b(filament|forge|memecoin\w*|tokens?|coins?|bonding.curve|graduat\w*)\b/i.test(q)||/\$[a-z\d]{2,16}\b/i.test(q)||/0x[0-9a-f]{40}\b/i.test(q)
const reserved=new Set(['lcai','eth','usdc','cro','ai','dex','nft','lp','dao','rpc','api','mainnet','testnet'])
const upperTicker=q=>[...q.matchAll(/\b[A-Z][A-Z0-9]{1,13}\b/g)].some(m=>!reserved.has(m[0].toLowerCase()))
export function findForgeTokens(question,coins){
 const addresses=(question.toLowerCase().match(/0x[0-9a-f]{40}\b/g)||[]).filter(a=>a!==forge)
 if(addresses.length)return coins.filter(c=>addresses.includes(c.token)||addresses.includes(c.creator)&&/\b(creator|launch\w*)\b/i.test(question))
 const q=normalize(question),explicit=new Set([...question.matchAll(/\$([\p{L}\p{N}]{1,18})/gu)].map(m=>normalize(m[1])))
 const matches=coins.map(c=>{
  const name=normalize(c.name),symbol=normalize(c.symbol)
  const nameHit=name&&name.length>=3&&contains(q,name)
  const symbolHit=symbol&&symbol.length>=2&&!reserved.has(symbol)&&(explicit.has(symbol)||contains(q,symbol)&&(tokenCue(question)||upperTicker(question)||q===symbol))
  return {c,score:nameHit?100+name.length:symbolHit?50:0}
 }).filter(x=>x.score)
 if(!matches.length)return []
 const max=Math.max(...matches.map(x=>x.score))
 if(/\b(compare|versus|vs| and )\b/i.test(question))return matches.map(x=>x.c)
 // Preserve every duplicate ticker or exact name; prefer longer named matches.
 return matches.filter(x=>x.score===max).map(x=>x.c)
}
const listIntent=q=>/\b(list|which|how many|count|show|discover|recent|newest|all)\b/i.test(q)&&/\b(tokens?|coins?|launch\w*|graduat\w*)\b/i.test(q)
const directMechanism=q=>/\b(how|why|what|explain|describe|function\w*)\b/i.test(q)&&/\b(forge|filament|bonding.curve|graduation|liquidity|memecoin)\b/i.test(q)
function indexRecord(feed,question){
 const all=feed.coins,graduated=all.filter(c=>c.graduated),onCurve=all.filter(c=>!c.graduated)
 const filtered=/\b(on (?:the )?curve|not graduated|ungraduated)\b/i.test(question)?onCurve:/\bgraduated\b/i.test(question)&&!/\b(all|both)\b/i.test(question)?graduated:all
 const shown=filtered.slice(0,60)
 const summary=all.length+' Forge launches at block '+feed.block+' ('+new Date(feed.checked).toISOString()+'). '+onCurve.length+' are on the curve and '+graduated.length+' are graduated. '+filtered.length+' match the selected stage. '+shown.map(c=>(c.name||c.symbol||c.token)+' ('+c.symbol+', '+(c.graduated?'graduated':'on curve')+')').join('; ')+(shown.length<filtered.length?'. More matches in Token Discovery.':'.')+' Listings do not verify utility or safety.'
 return record('forge:index','Filament Forge · Token directory',summary,'https://lightscan.app/address/'+forge,{status:'On-chain snapshot',sourceLabel:'Forge event history and token count',reviewedAt:new Date(feed.checked).toISOString().slice(0,10)})
}
const shorten=s=>typeof s==='string'?s.replace(/[\p{Cc}\p{Cf}]/gu,' ').trim().slice(0,1500):''
export async function metadataFromURI(uri,request=fetch){
 if(typeof uri!=='string'||uri.length>65536)return null
 try{
  let json
  if(uri.startsWith('data:application/json;base64,')){
   json=JSON.parse(Buffer.from(uri.slice("data:application/json;base64,".length),'base64').toString('utf8'))
  }else if(uri.startsWith('data:application/json,')){
   json=JSON.parse(decodeURIComponent(uri.slice("data:application/json,".length)))
  }else{
   let url
   if(/^ipfs:\/\/[a-zA-Z0-9]{32,100}(?:\/[a-zA-Z0-9_.-]+)*$/.test(uri)&&!uri.includes('..'))url='https://ipfs.io/ipfs/'+uri.slice(7)
   else{const u=new URL(uri);if(u.origin!=='https://filament.exchange'||u.username||u.password||u.hash)return null;url=u.href}
   const res=await request(url,{redirect:'error',signal:AbortSignal.timeout(2500),headers:{Accept:'application/json'}})
   if(!res.ok||!/^application\/(?:[\w.+-]*\+)?json\b/i.test(res.headers.get('content-type')||'')||!res.body)return null
   const reader=res.body.getReader(),parts=[];let bytes=0
   try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>32768)return null;parts.push(Buffer.from(value))}}finally{await reader.cancel().catch(()=>{})}
   json=JSON.parse(Buffer.concat(parts).toString('utf8'))
  }
  if(!json||Array.isArray(json)||typeof json!=='object')return null
  const notes=['description','utility','purpose','roadmap'].flatMap(k=>shorten(json[k])?[k+': '+shorten(json[k])]:[])
  return notes.length?notes.join('\n').slice(0,2500):null
 }catch{return null}
}
export async function tokenEvidence(coin,feed,question,storage,{readDetails=details,readMetadata=metadataFromURI}={}){
 const name=coin.name||coin.symbol||coin.token,id='forge:'+coin.token
 const d=await readDetails(coin).catch(()=>null)
 let summary='Forge token '+coin.token+'; creator wallet '+coin.creator+'. '+((d?.graduated??coin.graduated)?'Graduated to the DEX':'On the bonding curve')+' (listing snapshot block '+feed.block+', '+new Date(feed.checked).toISOString()+').'
 if(d){
  const time=d.checked?new Date(d.checked).toISOString():new Date(feed.checked).toISOString()
  summary+=' Contract details observed '+time+'.'
  if(!d.graduated&&d.progress!=null)summary+=' Graduation progress '+d.progress+'%.'
  if(!d.graduated&&d.raised!=null)summary+=' LCAI raised '+d.raised+'.'
  if(d.curvePrice!=null)summary+=' Curve spot quote '+d.curvePrice+' LCAI per token.'
  if(d.market)summary+=' Pool '+d.market.pair+' has '+d.market.lcai+' wrapped LCAI and '+d.market.tokens+' tokens in reserves. Reserve ratio '+d.market.price+' WLCAI per token, before fees or slippage.'
 }else summary+=' Current contract details unavailable.'
 summary+=' Intended utility and safety are unverified. See creator statements where available.'
 const token=record(id,name+(coin.symbol?' ('+coin.symbol+')':''),summary,'https://lightscan.app/token/'+coin.token,{route:'#forge/'+coin.token,status:'On-chain snapshot',sourceLabel:'Forge contract',reviewedAt:new Date(feed.checked).toISOString().slice(0,10),planned:['No independently verified roadmap. Consult creator statements.']})
 const [rows,metadata]=await Promise.all([discussion({action:'forge-list'},coin,storage,null).catch(()=>null),d?.metadataURI?readMetadata(d.metadataURI).catch(()=>null):null])
 const claims=(rows||[]).filter(r=>r.reply?.learn===true).map(r=>({id:r.id,project:id,name:token.name,role:'creator',title:r.text,text:r.reply.text,created:r.reply.created}))
 const replies=rankEvidence(claims,question)
 if(metadata)replies.push({id:'metadata-'+coin.token,project:id,name:token.name,role:'metadata',excerpt:metadata,date:new Date(d.checked||feed.checked).toISOString(),source:token.sourceUrl})
 if(!rows)token.summary=token.description=token.summary+' Creator Q&A temporarily unavailable.'
 return {record:token,replies}
}
// Null means preserve the existing project retrieval flow.
export async function resolveForgeKnowledge(question,projectId,storage,{readCatalog=catalog,readDetails=details,readMetadata=metadataFromURI,allowNameLookup=false}={}){
 const scoped=typeof projectId==='string'&&projectId.startsWith('forge:')
 if(projectId&&!scoped&&projectId!=='filament')return null
 const cue=tokenCue(question)||upperTicker(question)||scoped||projectId==='filament'
 if(!cue&&!allowNameLookup)return null
 const guide=forgeReference(question)
 // A mechanism question does not require a live catalog or a ticker match.
 if(!scoped && isCurveQuestion(question))return {records:[guide],replies:[],unsupported:false,forgeAnswer:true}
 const explicitGuide=projectId==='filament'||/\b(forge|filament|bonding.curve|graduation|memecoin)\b/i.test(question)
 if(projectId==='forge:guide')return {records:[guide],replies:[],unsupported:false}
 let feed
 try{feed=await readCatalog()}catch{
  if(!cue)return null
  const unavailable=record('forge:index','Forge live data unavailable','The current Forge catalog could not be verified. Open Token Discovery or retry. No current token counts, prices, ownership or graduation status can be confirmed.',guideURL,{status:'Unavailable'})
  return {records:[unavailable,...(explicitGuide?[guide]:[])],replies:[],unsupported:false}
 }
 let matches=scoped?feed.coins.filter(c=>c.token===projectId.slice(6)):findForgeTokens(question,feed.coins)
 if(!matches.length){
  if(scoped&&projectId!=='forge:index')return {records:[],replies:[],unsupported:true}
  if(listIntent(question)||projectId==='forge:index')return {records:[indexRecord(feed,question),guide],replies:[],unsupported:false,forgeAnswer:true}
  if(/0x[0-9a-f]{40}\b/i.test(question)&&!question.toLowerCase().includes(forge)||/\$[a-z\d]{2,16}\b/i.test(question)&&![...question.matchAll(/\$([a-z\d]{2,16})\b/gi)].every(m=>reserved.has(m[1].toLowerCase()))){
   return {records:[record('forge:index','Token not found in Forge','No matching token contract was found in the current Forge catalog. Check the full contract address or browse Token Discovery. It may be a token from another launch platform.',guideURL)],replies:[],unsupported:false,forgeAnswer:true}
  }
  if(explicitGuide||directMechanism(question))return {records:[guide],replies:[],unsupported:false,forgeAnswer:true}
  return null
 }
 const ambiguous=matches.length>1&&!/\b(compare|versus|vs)\b/i.test(question)
 if(ambiguous||matches.length>3){
  const summary='Multiple Forge tokens match. Select the intended contract: '+matches.slice(0,20).map(c=>(c.name||c.symbol)+' ('+c.symbol+') '+c.token).join('; ')+'. No creator information or market values have been combined.'
  return {records:[record('forge:index','Choose the token contract',summary,guideURL)],replies:[],unsupported:false,forgeAnswer:true}
 }
 const results=await Promise.all(matches.map(c=>tokenEvidence(c,feed,question,storage,{readDetails,readMetadata})))
 return {records:[...results.map(r=>r.record),guide],replies:results.flatMap(r=>r.replies),unsupported:false,forgeAnswer:true,comparison:results.length>1}
}
