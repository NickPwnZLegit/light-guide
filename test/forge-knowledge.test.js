import test from 'node:test'
import assert from 'node:assert/strict'
import {findForgeTokens,resolveForgeKnowledge,metadataFromURI,forgeReference} from '../lib/forgeKnowledge.js'
const token=i=>'0x'+String(i).repeat(40)
const coins=[{token:token(1),creator:token(8),name:'Light of Hope Project',symbol:'LOH',graduated:false},
{token:token(2),creator:token(9),name:'Other Hope',symbol:'LOH',graduated:true},
{token:token(3),creator:token(9),name:'Pixel Garden',symbol:'PIXEL',graduated:true}]
const feed={coins,block:42,checked:Date.UTC(2026,11,28)}
const keys=[]
const storage={get:async key=>{keys.push(key);return {stream:JSON.stringify([
 {id:'yes',text:'What is the utility?',reply:{text:'The creator plans public gaming utilities.',created:feed.checked,learn:true}},
 {id:'no',text:'What is the utility?',reply:{text:'Never include this answer.',created:feed.checked,learn:false}}])}}}
const options={enableForge:true,readCatalog:async()=>feed,readDetails:async c=>({graduated:c.graduated,progress:31.49,curvePrice:'0.005',raised:'30690',checked:feed.checked,metadataURI:'data:application/json,'+encodeURIComponent(JSON.stringify({description:'A community token.'}))})}
test('duplicate tickers resolve to all candidate contracts and full name wins',()=>{
 assert.equal(findForgeTokens('what is $LOH?',coins).length,2)
 assert.equal(findForgeTokens('what is Light of Hope Project token?',coins)[0].token,token(1))
 assert.equal(findForgeTokens('explain '+token(3),coins)[0].token,token(3))
 assert.deepEqual(findForgeTokens('what is $LCAI?',coins),[])
})
test('ambiguous ticker does not include claims or read discussion storage',async()=>{
 const before=keys.length
 const r=await resolveForgeKnowledge('What is $LOH utility?',undefined,storage,options)
 assert.equal(r.replies.length,0);assert.equal(keys.length,before)
 assert.match(r.records[0].summary,/Multiple Forge tokens match/)
})
test('global token lookup retrieves curve and creator opt-in only, with labelled metadata',async()=>{
 const r=await resolveForgeKnowledge('What is the Light of Hope Project token utility?',undefined,storage,options)
 assert.equal(r.records[0].id,'forge:'+token(1))
 assert.match(r.records[0].summary,/31.49%/)
 assert.equal(r.replies[0].role,'creator')
 assert.equal(r.replies[1].role,'metadata')
 assert.ok(!JSON.stringify(r).includes('Never include this answer'))
 assert.equal(keys.at(-1),'forge/v1/9200/'+token(1)+'.json')
})
test('general mechanism and current catalog are separate evidence',async()=>{
 const r=await resolveForgeKnowledge('Which tokens have graduated on Forge?',undefined,storage,options)
 assert.match(r.records[0].summary,/3 Forge launches/)
 assert.match(r.records[0].summary,/2 are graduated/)
 assert.match(forgeReference('What functions are available?').summary,/curveStats/)
})
test('only safe metadata sources are fetched; inline JSON can be read locally',async()=>{
 const data={description:'Community utility',image:'https://invalid.example/a'}
 const b64='data:application/json;base64,'+Buffer.from(JSON.stringify(data)).toString('base64')
 assert.equal(await metadataFromURI(b64),'description: Community utility')
 const forbidden=async()=>{throw Error('Should never request')}
 assert.equal(await metadataFromURI('https://evil.example/token',forbidden),null)
 assert.equal(await metadataFromURI('http://127.0.0.1/private',forbidden),null)
})
test('unavailable data never becomes a fabricated current count',async()=>{
 const r=await resolveForgeKnowledge('Which Forge tokens are live?',undefined,storage,{readCatalog:async()=>{throw Error()}})
 assert.match(r.records[0].summary,/could not be verified/)
 assert.equal(r.replies.length,0)
})
test('main Intelligence resolver routes a token query into the new retrieval layer',async()=>{
 const {resolveEvidence}=await import('../lib/questions.js')
 const result=await resolveEvidence('What is the Light of Hope Project token utility?',undefined,storage,options)
 assert.equal(result.records[0].id,'forge:'+token(1))
 assert.equal(result.forgeAnswer,true)
 assert.ok(result.replies.some(r=>r.role==='creator'))
 const nonToken=await resolveEvidence('What does Light of Hope do?','light-of-hope-social',{get:async()=>null},options)
 assert.ok(nonToken.records.every(r=>!r.id.startsWith('forge:')))
 const unknown=await resolveEvidence('Tell me about token '+token(5),undefined,storage,options)
 assert.match(unknown.records[0].summary,/No matching token contract/)
})

test('external inference defaults to no Forge retrieval without explicit enablement',async()=>{const {resolveEvidence}=await import('../lib/questions.js');const r=await resolveEvidence('token utility','forge:'+token(1),storage);assert.equal(r.unsupported,true);assert.deepEqual(r.replies,[])})
