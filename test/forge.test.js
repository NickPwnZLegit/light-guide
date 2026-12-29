import test from 'node:test'
import assert from 'node:assert/strict'
import {Interface,Wallet} from 'ethers'
import {decode,discussion} from '../lib/forge.js'
import {forge,message} from '../src/data/forge.js'
const origin='https://guide.example',user=Wallet.createRandom(),creator=Wallet.createRandom()
const token='0x'+'1'.repeat(40),other='0x'+'2'.repeat(40),coin={token,creator:creator.address.toLowerCase()}
test('same ticker stays separate, foreign logs ignored and graduation scoped to token',()=>{
 const abi=['event CoinCreated(address indexed token,address indexed creator,string name,string symbol)','event Graduated(address indexed token)']
 const iface=new Interface(abi)
 const log=(n,args)=>({address:forge,blockNumber:'0xff',...iface.encodeEventLog(iface.getEvent(n),args)})
 const rows=decode(abi,[token,other].map(t=>log('CoinCreated',[t,creator.address,'Same','S'])).concat(log('Graduated',[other]),{...log('Graduated',[token]),address:other}))
 assert.deepEqual(rows.map(r=>r.graduated),[false,true])
 assert.equal(rows[0].creator,coin.creator)
 assert.deepEqual(rows.map(c=>c.graduationBlock),[null,255])
 assert.throws(()=>decode(abi,[]))
})
async function sign(account,fields={}){
 const body={action:'forge-post',token,question:'',wallet:account.address.toLowerCase(),text:'What is planned?',learn:false,issued:Date.now(),...fields}
 return {...body,signature:await account.signMessage(message(origin,body))}
}
function mock(){
 const map=new Map()
 return {get:async key=>map.has(key)?{stream:map.get(key),blob:{etag:'1'}}:null,put:async(k,v)=>map.set(k,v)}
}
test('free signed posts are idempotent, wallet-private and token scoped',async()=>{
 const storage=mock(),post=await sign(user)
 const rows=await discussion(post,coin,storage,origin)
 assert.equal(rows.length,1)
 assert.deepEqual(rows,await discussion(post,coin,storage,origin))
 assert.ok(!JSON.stringify(rows).includes(post.wallet))
 await assert.rejects(discussion({...post,token:other},{...coin,token:other},storage,origin))
 await assert.rejects(discussion(post,coin,storage,'https://other.example'))
 await assert.rejects(discussion(await sign(user,{issued:1}),coin,storage,origin))
})
test('only the launch signer may reply, learning choice is signed',async()=>{
 const storage=mock(),[row]=await discussion(await sign(user),coin,storage,origin)
 const fields={question:row.id,text:'Launch notes',learn:true}
 await assert.rejects(discussion(await sign(user,fields),coin,storage,origin))
 const reply=await sign(creator,fields)
 await assert.rejects(discussion({...reply,learn:false},coin,storage,origin))
 assert.equal((await discussion(reply,coin,storage,origin))[0].reply.learn,true)
 await assert.rejects(discussion(reply,coin,storage,origin))
})
test('limit five per launch wallet and reject oversized questions',async()=>{
 const storage=mock()
 for(let i=0;i<5;i++)await discussion(await sign(user,{text:'Question '+i}),coin,storage,origin)
 await assert.rejects(discussion(await sign(user),coin,storage,origin),{publicStatus:429})
 await assert.rejects(discussion(await sign(user,{text:'a '.repeat(251)}),coin,storage,origin),{publicStatus:400})
})

test('verified event interface and scoped opted-in intelligence evidence',async()=>{
 const abi=['event TokenCreated(address indexed token,address indexed creator,string name,string symbol,string metadataURI,uint256 vLcai0,address pair)','event Graduation(address indexed token,address indexed pair,uint256 lcaiToPool,uint256 tokensToPool,uint256 liquidityBurned)']
 const iface=new Interface(abi)
 const log=(name,args)=>({address:forge,blockNumber:'0xff',...iface.encodeEventLog(iface.getEvent(name),args)})
 const created=log('TokenCreated',[token,creator.address,'A','A','',0,other])
 const coins=decode(abi,[created,log('Graduation',[token,other,1,2,3])])
 assert.equal(coins[0].graduated,true)
 const storage=mock(),[row]=await discussion(await sign(user),coin,storage,origin)
 await discussion(await sign(creator,{question:row.id,text:'We plan a game community.',learn:true}),coin,storage,origin)
 const {forgeEvidence}=await import('../lib/forge.js')
 const feed=async()=>({coins,block:255,checked:Date.now()})
 const result=await forgeEvidence('game community','forge:'+token,storage,feed)
 assert.equal(result.replies[0].role,'creator')
 assert.equal(result.replies[0].excerpt,'We plan a game community.')
 assert.deepEqual((await forgeEvidence('game community','forge:'+other,storage,feed)).replies,[])
})
