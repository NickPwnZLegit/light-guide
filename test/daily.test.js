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
