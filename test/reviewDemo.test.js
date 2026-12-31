import test from 'node:test'
import assert from 'node:assert/strict'
import {Wallet,getBytes} from 'ethers'
import {demoWallet,verifyDemo} from '../src/data/reviewDemo.js'
import handler from '../api/submissions.js'

test('only previews advertise a practice queue',async()=>{
 for(const env of ['production','development','preview']){
   process.env.VERCEL_ENV=env
   const res={setHeader(){},status(){return this},json(body){this.data=body}}
   await handler({method:'GET',query:{status:'demo'}},res)
   assert.deepEqual(res.data,{demo:env==='preview'})
 }
})
test('demo asks only for a fresh message signature and refuses mismatched signers',async()=>{
 const signer=Wallet.createRandom()
 const wallet={request:({method,params})=>{
   assert.equal(method,'personal_sign')
   return signer.signMessage(getBytes(params[0]))
 }}
 assert.equal(demoWallet(signer.address),false)
 assert.equal(await verifyDemo({wallet,address:signer.address},'https://example.test'),true)
 assert.equal(await verifyDemo({wallet,address:Wallet.createRandom().address},'https://example.test'),false)
})

import {advance,steps} from '../src/data/reviewDemo.js'
test('practice intake requires both simulated reviews, with no direct publish action',()=>{
 const run=(...events)=>events.reduce(advance,'draft')
 assert.equal(run('Submit sample','Recommend','Simulate second approval','Preview listing'),'preview')
 for(const stage of Object.keys(steps)){
   if(stage!=='eligible')assert.throws(()=>advance(stage,'Preview listing'))
   assert.throws(()=>advance(stage,'Publish'))
 }
})
test('revisions require a fresh review and rejection closes a sample',()=>{
 assert.equal(advance('revision','Submit revised sample'),'inbox')
 assert.equal(advance('inbox','Request changes'),'revision')
 assert.equal(advance('team','Simulate return'),'revision')
 assert.equal(advance('team','Simulate rejection'),'declined')
 assert.equal(advance('inbox','Decline'),'declined')
 assert.deepEqual(Object.keys(steps.declined),[])
})
