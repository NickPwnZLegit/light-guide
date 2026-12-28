import {Interface,verifyMessage,ZeroAddress,formatUnits} from 'ethers'
import {createHash} from 'node:crypto'
import {forge,message} from '../src/data/forge.js'
import {validQuestion} from '../src/data/questions.js'
const addr=x=>typeof x==='string'&&/^0x[0-9a-f]{40}$/.test(x)&&x!==ZeroAddress
function fail(publicStatus,msg){throw Object.assign(Error(msg),{publicStatus})}
async function json(url,body){
 const response=await fetch(url,{signal:AbortSignal.timeout(8000),redirect:'follow',...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})})
 if(!response.ok)throw Error('Source unavailable')
 return response.json()
}
async function rpc(method,params=[]){
 const data=await json('https://rpc.mainnet.lightchain.ai',{jsonrpc:'2.0',id:1,method,params})
 if(data.error||data.result==null)throw Error('RPC unavailable')
 return data.result
}
const clean=s=>String(s||'').replace(/[\p{Cc}\p{Cf}]/gu,'').slice(0,80)
export function decode(abi,logs){
 const iface=new Interface(abi),coins=new Map(),graduated=new Set()
 for(const row of logs){
  if(row.address?.toLowerCase()!==forge||row.removed===true)continue
  const event=iface.parseLog(row)
  if(!event)continue
  const values=Object.fromEntries(event.fragment.inputs.map((p,i)=>[p.name.toLowerCase().replace(/^_/,''),event.args[i]]))
  const token=(values.token||values.coin||values.tokenaddress)?.toLowerCase()
  if(!addr(token))continue
  if(/graduated$/i.test(event.name)){graduated.add(token);continue}
  const creator=values.creator?.toLowerCase()
  if(!addr(creator))continue
  coins.set(token,{token,creator,name:clean(values.name),symbol:clean(values.symbol),block:Number(row.blockNumber)})
 }
 if(!coins.size||[...graduated].some(t=>!coins.has(t)))throw Error('Incomplete Forge history')
 return [...coins.values()].map(c=>({...c,graduated:graduated.has(c.token)})).sort((a,b)=>b.block-a.block)
}
async function discover(){
 const tip=await rpc('eth_blockNumber')
 if(BigInt(await rpc('eth_chainId'))!==9200n)throw Error('Wrong chain')
 let abi,base
 for(const host of ['lightscan.app','mainnet.lightscan.app']){
  try{
   base='https://'+host+'/api'
   const data=await json(base+'/v2/smart-contracts/'+forge)
   if(data.is_verified&&Array.isArray(data.abi)){abi=data.abi;break}
  }catch{}
 }
 if(!abi)fail(503,'Lightscan could not confirm the Forge interface. Open Filament or retry.')
 const events=abi.filter(e=>e.type==='event'&&(/graduated$/i.test(e.name)||(/created|launched|forged/i.test(e.name)&&e.inputs.some(i=>/^_?creator$/i.test(i.name)))))
 if(!events.some(e=>/graduated$/i.test(e.name))||events.length<2)fail(503,'Public Forge ABI: '+JSON.stringify(abi.filter(e=>e.type==='event'||e.type==='function'&&['view','pure'].includes(e.stateMutability))))
 const logs=await Promise.all(events.map(async e=>{
  const topic0=new Interface([e]).getEvent(e.name).topicHash
  const query=new URLSearchParams({module:'logs',action:'getLogs',address:forge,fromBlock:'0',toBlock:String(Number(tip)),topic0})
  let rows
  try{const data=await json(base+'?'+query)
   if(data.status==='1'&&Array.isArray(data.result))rows=data.result
  }catch{}
  if(!rows)rows=await rpc('eth_getLogs',[{address:forge,fromBlock:'0x0',toBlock:tip,topics:[topic0]}])
  if(rows.length>=1000||!rows.length)throw Error('Check event coverage')
  return rows.map(r=>({...r,topics:r.topics.filter(Boolean)}))
 }))
 return {coins:decode(events,logs.flat()),block:Number(tip),checked:Date.now()}
}
let cache,inflight
export async function catalog(){
 if(cache&&Date.now()-cache.checked<60000)return cache
 inflight??=discover().then(data=>cache=data).finally(()=>{inflight=null})
 return inflight
}
const erc=new Interface(['function getPair(address,address) view returns(address)','function balanceOf(address) view returns(uint256)','function decimals() view returns(uint8)','function name() view returns(string)','function symbol() view returns(string)','function getReserves() view returns(uint112,uint112,uint32)','function token0() view returns(address)','function token1() view returns(address)'])
export async function details(coin,wallet){
 const read=async(to,fn,...args)=>erc.decodeFunctionResult(fn,await rpc('eth_call',[{to,data:erc.encodeFunctionData(fn,args)},'latest']))
 const one=async(fn,...args)=>(await read(coin.token,fn,...args))[0]
 const [decimals,held,balance,name,symbol]=await Promise.all([one('decimals'),one('balanceOf',forge),addr(wallet)?one('balanceOf',wallet):null,one('name'),one('symbol')])
 const supply=800000000n*10n**decimals
 const progress=coin.graduated?100:held<=supply?Number((supply-held)*10000n/supply)/100:null
 let market=null
 if(coin.graduated){
  const factory='0x5cf3b069ddb232d1adc5139a9efb30c48f629389'
  const wrapped='0xd73cedfc5b894323bdb18a1e31e7bb186fce5f64'
  try{
   const [pair]=await read(factory,'getPair',coin.token,wrapped)
   if(pair!==ZeroAddress){
    const [[a],[b],reserves]=await Promise.all([read(pair,'token0'),read(pair,'token1'),read(pair,'getReserves')])
    const i=a.toLowerCase()===coin.token?0:1
    if([a,b][i].toLowerCase()===coin.token&&[a,b][1-i].toLowerCase()===wrapped&&reserves[i]>0n&&reserves[1-i]>0n){
     market={pair,lcai:formatUnits(reserves[1-i],18),tokens:formatUnits(reserves[i],decimals),
      price:formatUnits(reserves[1-i]*10n**(decimals+12n)/reserves[i],30)}
    }
   }
  }catch{} // A missing pair must not hide a valid wallet balance.
 }
 return {market,progress,name:clean(name),symbol:clean(symbol),balance:balance===null?null:formatUnits(balance,decimals)}
}
const hash=s=>createHash('sha256').update(s).digest('hex')
export async function discussion(input,coin,storage,origin){
 const path='forge/v1/9200/'+coin.token+'.json'
 const file=await storage.get(path,{access:'private',useCache:false})
 const rows=file?await new Response(file.stream).json():[]
 const view=()=>rows.map(({author,...row})=>row)
 if(input.action==='forge-list')return view()
 const {token,wallet,question,text,issued,signature,learn}=input
 if(!origin||token!==coin.token||!addr(wallet)||!validQuestion(text)||text.length>2500||
 typeof learn!=='boolean'||!Number.isSafeInteger(issued)||Math.abs(Date.now()-issued)>300000||
 typeof question!=='string'||(!question&&learn))fail(400,'Check the message and sign again.')
 const signed=message(origin,input)
 let signer
 try{signer=verifyMessage(signed,signature).toLowerCase()}catch{}
 if(signer!==wallet)fail(403,'Wallet signature required.')
 const id=hash(signed),author=hash(token+wallet),created=Date.now()
 if(question){
  if(signer!==coin.creator)fail(403,'Only the launch wallet can answer.')
  const row=rows.find(r=>r.id===question)
  if(!row||row.reply)fail(409,'Refresh this thread.')
  row.reply={text,created,learn}
 }else{
  if(rows.some(r=>r.id===id))return view()
  if(rows.length>=500||rows.filter(r=>r.author===author&&created-r.created<86400000).length>=5)fail(429,'Question limit reached for this token.')
  rows.unshift({id,author,text,created})
 }
 if(file&&!file.blob?.etag)throw Error('Missing version')
 await storage.put(path,JSON.stringify(rows),{access:'private',addRandomSuffix:false,...(file?{ifMatch:file.blob.etag}:{allowOverwrite:false})})
 return view()
}
