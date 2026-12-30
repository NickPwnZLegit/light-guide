import test from 'node:test'
import assert from 'node:assert/strict'
import {publicDiscussions,resolveEvidence} from '../lib/questions.js'
import {checkedAnswer} from '../lib/checkedAnswer.js'
import {citations} from '../lib/sourceCheck.js'
const q='How does a bonding curve work on Filament Forge?'
test('the reported question uses a cited mechanism source without live market data',async()=>{
 let calls=0
 const data=await resolveEvidence(q,null,{}, {enableForge:true,readCatalog:async()=>{calls++;throw Error()}})
 assert.equal(calls,0)
 assert.equal(data.records[0].id,'forge:guide')
 assert.equal(citations(data)[0].url,'https://filament.exchange/forge/guide')
 for(const raw of ['Unsupported text','Unknown from these sources. [1]','Invalid citation [2]']){
   const result=checkedAnswer(q,raw,data.records,[])
   assert.ok(result.fallback)
   assert.match(result.answer,/Guide summary/)
   assert.match(result.answer,/reserve state/)
   assert.match(result.answer,/Graduation/)
   assert.doesNotMatch(result.answer,/Invalid citation|Unsupported text/)
 }
 assert.equal(checkedAnswer(q,'Cited [1]',data.records,[]).fallback,false)
 assert.match(checkedAnswer('What is the current price?','Bad',data.records,[]).answer,/^Unknown/)
 assert.deepEqual(citations({records:[{...data.records[0],sourceUrl:'https://fake.example'}]}),[])
})
test('project teams can find unanswered questions across pages without publishing private fields',async()=>{
 const items=Array.from({length:25},(_,i)=>({text:'Question '+i,id:String(i),created:i,authorKey:'private',reply:i%2?{text:'Answered',created:99}:null}))
 const db={list:async()=>({blobs:[{pathname:'guide-questions/v1/pwnz.json'}]}),get:async()=>({stream:JSON.stringify(items)})}
 const first=await publicDiscussions(db,null,true)
 const second=await publicDiscussions(db,first.cursor,true)
 const rows=first.rows.concat(second.rows)
 assert.equal(new Set(rows.map(r=>r.id)).size,13)
 assert.ok(rows.every(r=>!r.answer&&!r.authorKey&&r.project==='pwnz'))
 assert.equal(second.cursor,null)
})
