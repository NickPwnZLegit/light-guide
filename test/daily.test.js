import test from 'node:test';
import assert from 'node:assert/strict';
import {Wallet} from 'ethers';

function store() {
  const files=new Map();
  return {
    async get(key) {
      const row=files.get(key);
      return row && {stream:row.value,blob:{etag:row.etag}};
    },
    async put(key,value,opt) {
      assert.equal(opt.access,'private');
      const row=files.get(key);
      if (row && (!opt.ifMatch || row.etag!==opt.ifMatch)) throw Error('conflict');
      files.set(key,{value,etag:String(Number(row?.etag||0)+1)});
    }
  };
}
import {reserveDaily} from '../lib/daily.js'
import {capacity,cheapest} from '../lib/sponsor.js'
const a='0x'+'ab'.repeat(20),b='0x'+'cd'.repeat(20)
test('sponsor first, then five free, with UTC reset',async()=>{
 const s=store(),now=new Date('2026-12-28T23:59:59Z')
 assert.ok((await reserveDaily(s,a,'sponsored',10,now)).accepted)
 assert.equal((await reserveDaily(s,a.toUpperCase(),'sponsored',10,now)).accepted,false)
 for(let i=0;i<6;i++)assert.equal((await reserveDaily(s,a,'free',0,now)).accepted,i<5)
 assert.ok((await reserveDaily(s,a,'sponsored',10,new Date(+now+1000))).accepted)
})
test('concurrent reservations respect wallet and global caps',async()=>{
 for(const wallets of [[a,a,a],[a,b]]){
 const s=store()
 const results=await Promise.all(wallets.map(w=>reserveDaily(s,w,'sponsored',wallets.length===3?10:1)))
 assert.equal(results.filter(x=>x.accepted).length,1)
 }
})
test('disabled by default, only affordable served chat models',async()=>{
 assert.equal(capacity({}),0)
 const models=[{id:'llama3-8b'},{id:'gemma4:e2b'},{id:'tts-piper'}]
 assert.equal(await cheapest(models,async n=>n==='llama3-8b'?2n:1n),'gemma4:e2b')
 assert.equal(await cheapest(models,async()=>20000000000000001n),undefined)
 await assert.rejects(cheapest(models,async()=>{throw Error()}))
})
import {publish,history,validPublic} from '../lib/publicChat.js'
test('public archive preserves answers, excludes wallet metadata and blocks sensitive input',async()=>{
 const s=store()
 assert.ok(!validPublic('balance '+a))
 assert.ok(!validPublic('email me a@b.com'))
 assert.ok(await publish(s,'How does this work?','Example '+a,'Sponsored',{job_id:'123',address:a}))
 let prefix
 const put=s.put
 s.put=async(k,...args)=>{prefix=k;return put(k,...args)}
 await publish(s,'How does this work?','Example '+a,'Sponsored',{job_id:'123',address:a})
 s.list=async()=>({blobs:[{pathname:prefix},{pathname:'private/key'}]})
 const {rows}=await history(s,null,true)
 assert.equal(rows.length,1)
 assert.equal(rows[0].jobId,'123')
 assert.equal(rows[0].answer,'Example [redacted]')
 assert.ok(!JSON.stringify(rows).includes(a))
})
import {sharedRemaining} from '../lib/daily.js'
import {purgeExpired,archive,utcDay} from '../lib/chatDay.js'
import {learn,prioritize} from '../lib/chatLearning.js'
test('even a higher setting cannot exceed five global slots under contention',async()=>{
 const s=store(),now=new Date('2026-12-28T23:59:59Z')
 const addresses=Array.from({length:12},(_,i)=>'0x'+String(i).padStart(40,'0'))
 const calls=await Promise.all(addresses.map(w=>reserveDaily(s,w,'sponsored',900,now)))
 assert.equal(calls.filter(c=>c.accepted).length,5)
 assert.equal(await sharedRemaining(s,now),0)
 assert.equal(await sharedRemaining(s,+now+1000),5)
 assert.equal((await reserveDaily(s,addresses[11],'free',0,now)).remaining,4)
 assert.equal(capacity({GUIDE_SPONSOR_ENABLED:'true',GUIDE_AI_CONFIG:a,LIGHTCHAIN_API_KEY:'mock'}),5)
})
test('expired chats and quota records only, no unrelated deletes',async()=>{
 const day='2026-12-27',path='/8233000000000-12345678-1234-1234-1234-123456789012.json'
 const keys=[archive+day+path,'guide-ai/allowances/'+day+'/sponsored.json',archive+'2026-12-28'+path,'guide-ai/learning/source-counts.json','guide-questions/v1/abc.json',archive+day+'/misc']
 const deleted=[]
 await purgeExpired({get:async()=>({stream:JSON.stringify({kind:'Directory',date:0})}),list:async()=>({blobs:keys.map(pathname=>({pathname}))}),del:async paths=>deleted.push(...paths)},Date.parse('2026-12-28T00:00Z'))
 assert.deepEqual(deleted,[keys[1]])
 assert.equal(await publish(store(),'Yesterday?','Yesterday','Sponsored',null,day),false)
})
test('only topic and citation counts survive, primary and scoped results stay fixed',async()=>{
 const s=store(),records=['one','two','three'].map(id=>({id}))
 await learn(s,'wallet private wording','Sample generated answer [3]',records)
 await learn(s,'wallet private wording','Unknown from these sources.',records)
 const counts=JSON.parse((await s.get('guide-ai/learning/source-counts.json')).stream)
 assert.deepEqual(counts,{wallet:{'ref:three':1,'ref:unknown':1}})
 assert.deepEqual((await prioritize(s,'wallet',null,{records})).records.map(r=>r.id),['one','three','two'])
 assert.deepEqual((await prioritize(s,'wallet','one',{records})).records,records)
})
import {dailyStatus} from '../lib/daily.js'
test('wallet remaining counts persist across views, stay private and reset together',async()=>{
 const s=store(),now=Date.UTC(2026,11,28,23,59,59)
 await reserveDaily(s,a,'free',0,new Date(now))
 await reserveDaily(s,a,'sponsored',5,new Date(now))
 assert.deepEqual((await dailyStatus(s,a.toUpperCase(),true,now)).wallet,{free:4,sponsored:0})
 const other=await dailyStatus(s,b,true,now)
 assert.equal(other.remaining,4)
 assert.deepEqual(other.wallet,{free:5,sponsored:1})
 assert.equal((await dailyStatus(s,null,true,now)).wallet,null)
 assert.deepEqual((await dailyStatus(s,a,true,now+1000)).wallet,{free:5,sponsored:1})
})

import {directory,sponsored,lifetime} from '../lib/chatDay.js'
test('free history persists, sponsored answers expire individually and cleanup spares free records',async()=>{
 const s=store(),keys=[],put=s.put
 s.put=async(k,...args)=>{keys.push(k);return put(k,...args)}
 s.list=async({prefix})=>({blobs:keys.filter(k=>k.startsWith(prefix)).map(pathname=>({pathname}))})
 const removed=[]
 s.del=async paths=>removed.push(...paths)
 await publish(s,'Free question','Permanent','Directory')
 await publish(s,'Paid question','Temporary','Sponsored')
 const row=(await history(s,null,false,'sponsored')).rows[0]
 assert.ok(keys[0].startsWith(directory)&&keys[1].startsWith(sponsored))
 assert.equal(row.expiresAt,row.date+lifetime)
 assert.equal((await history(s,null,false,'sponsored',row.expiresAt-1)).rows.length,1)
 assert.equal((await history(s,null,false,'sponsored',row.expiresAt)).rows.length,0)
 assert.equal((await history(s,null,false,'directory',row.expiresAt+lifetime)).rows[0].answer,'Permanent')
 await purgeExpired(s,row.expiresAt-1)
 assert.deepEqual(removed,[])
 await purgeExpired(s,row.expiresAt)
 assert.deepEqual(removed,[keys[1]])
})
