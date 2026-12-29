import {Wallet} from 'ethers'
import auth from './api/lightchain/access.js'
import questions from './api/questions.js'
import {configuredOrigin} from './lib/guide.js'
import {list} from '@vercel/blob'
if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='qa-free-archive-391c1eff')process.exit(0)
const text='What’s the difference between Lightchain Mainnet and Testnet?'
const origin=configuredOrigin(),headers={host:new URL(origin).host,origin}
const wallet=Wallet.createRandom()
async function request(handler,body,query={}){
 const res={setHeader(){},status(n){this.code=n;return this},json(x){return x}}
 const out=await handler({method:body?'POST':'GET',headers,body,query},res)
 console.log('ArchiveCheck',body?.action||'read',res.code,!!out?.published,out?.rows?.length)
 if(res.code!==200)throw Error('ArchiveCheck failed')
 return out
}
const read=()=>request(questions,null,{chat:'public',service:'directory'})
const found=async()=> (await read()).rows.some(r=>r.question===text&&r.answer)
for(const prefix of ['guide-public-chat/v1/','guide-public-chat/v2/','guide-public-chat/v3/directory/']){
 const result=await list({prefix,limit:100})
 console.log('ArchiveCheck',prefix,result.blobs.length)
}
if(!await found()){
 const action='free-login'
 const {challenge,message}=await request(auth,{action,address:wallet.address})
 const {token}=await request(auth,{action,challenge,signature:await wallet.signMessage(message)})
 headers.authorization='Bearer '+token
 const result=await request(questions,{action:'knowledge-search',permanent:true,publish:true,text})
 if(!result.published)throw Error('ArchiveCheck save failed')
 delete headers.authorization
}
console.log('ArchiveCheck verified',await found())
