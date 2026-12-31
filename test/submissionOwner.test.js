import test from 'node:test'
import assert from 'node:assert/strict'
import {Wallet} from 'ethers'
import {login} from '../lib/guide.js'
import {reviewStatus,reviewer} from '../lib/submissionReview.js'
import submissions from '../api/submissions.js'
import files from '../api/submission-file.js'
import badges from '../api/badges.js'
const owner=Wallet.createRandom(),other=Wallet.createRandom()
const headers={origin:'https://example.test',host:'example.test'}
Object.assign(process.env,{GUIDE_AI_ORIGIN:headers.origin,BLOB_READ_WRITE_TOKEN:'tests-only',
 GUIDE_AI_WALLETS:JSON.stringify({admin:[owner.address,other.address]}),
 GUIDE_SUBMISSION_OWNER:owner.address.toLowerCase(),LIGHTCHAIN_REVIEW_TOKEN:'t'.repeat(40)})
async function signed(wallet,mode=false){
 const store={put:async()=>{}}
 const {challenge,message}=await login({headers,body:{address:wallet.address}},store,mode)
 const {token}=await login({headers,body:{challenge,signature:await wallet.signMessage(message)}},store,mode)
 return token
}
const request=token=>({method:'GET',query:{status:'owner',role:'developer'},headers:{...headers,authorization:'Bearer '+token}})
const response=()=>({setHeader(){},status(code){this.code=code;return this},json(value){this.value=value}})
test('signed owner gets the profile inbox, with separate team authority',async()=>{
 const req=request(await signed(owner)),res=response()
 await submissions(req,res)
 assert.equal(res.value.owner,true)
 assert.equal(reviewer(req,res,'lightchain'),false)
 assert.equal(reviewer(request(process.env.LIGHTCHAIN_REVIEW_TOKEN),res,'lightchain'),true)
})
test('free sessions, other admins and team credentials cannot impersonate owner',async()=>{
 for(const token of [await signed(owner,'free'),await signed(other),process.env.LIGHTCHAIN_REVIEW_TOKEN,'old-token']){
   for(const handler of [submissions,files,badges]){
     const req=request(token),res=response()
     if(handler===badges)Object.assign(req,{method:'POST',body:{action:'v7-review-list'}})
     await handler(req,res)
     assert.equal(res.code,403)
   }
   const res=response()
   await submissions({...request(token),method:'PATCH',body:{role:'developer',decision:'approve'}},res)
   assert.equal(res.code,403)
 }
})
test('only an owner wallet authorization and an independent approval satisfy review',()=>{
 const yes={decision:'approve'},admin={...yes,method:'owner-wallet',address:owner.address}
 assert.equal(reviewStatus(yes,yes),'pending')
 assert.equal(reviewStatus(admin,null),'pending')
 assert.equal(reviewStatus(null,yes),'pending')
 assert.equal(reviewStatus(admin,yes),'approved')
 assert.equal(reviewStatus(admin,{decision:'reject'}),'rejected')
})
