import test from 'node:test'
import assert from 'node:assert/strict'
import {Wallet} from 'ethers'
import {login} from '../lib/guide.js'
import {demoInbox,application,manageDemo} from '../lib/demoInbox.js'
import {reviewDocuments} from '../src/data/documentReview.js'
const headers={origin:'https://test.invalid',host:'test.invalid'}
const sample={name:'Example',description:'Example Testnet',network:'Testnet',consent:true,files:[{name:'a.txt',type:'text/plain',data:Buffer.from('Example Lightchain Mainnet').toString('base64')}]}
const res=()=>({status(code){this.code=code;return this},json(data){return {code:this.code,data}}})
test('demo intake isolates documents, blocks other wallets and limits submissions',async()=>{
 Object.assign(process.env,{VERCEL_ENV:'preview',GUIDE_AI_ORIGIN:headers.origin,BLOB_READ_WRITE_TOKEN:'local-unit-test'})
 const wallet=Wallet.createRandom(),docs=new Map()
 const db={async put(k,v,opt){assert.equal(opt.access,'private');docs.set(k,v)},async get(k){return docs.has(k)?{stream:docs.get(k),blob:{etag:'test'}}:null},async list({prefix}){return {blobs:[...docs.keys()].filter(k=>k.startsWith(prefix)).map(pathname=>({pathname}))}}}
 const {challenge,message}=await login({headers,body:{address:wallet.address}},db,'free')
 const auth=await login({headers,body:{challenge,signature:await wallet.signMessage(message)}},db,'free')
 const req={headers:{...headers,authorization:'Bearer '+auth.token},method:'POST',query:{demo:'submit'},body:sample}
 assert.equal((await demoInbox({...req,headers},res(),db)).code,403)
 assert.equal((await demoInbox(req,res(),db)).code,201)
 assert.equal((await demoInbox(req,res(),db)).code,409)
 assert.ok(![...docs.keys()].some(k=>k.startsWith('submissions/')))
 const list={...req,method:'GET',query:{demo:'list'}}
 assert.equal((await demoInbox(list,res(),db)).code,403)
 assert.equal((await demoInbox({...req,query:{demo:'login'},body:{address:wallet.address}},res(),db)).code,403)
 const rows=(await manageDemo(list,res(),db)).data.rows
 assert.equal(rows.length,1)
 assert.equal(rows[0].files,undefined)
 const item={...list,query:{demo:'item',id:rows[0].id}}
 assert.equal((await demoInbox(item,res(),db)).code,403)
 assert.deepEqual((await manageDemo(item,res(),db)).data.files,sample.files)
 const patch=status=>manageDemo({...item,method:'PATCH',body:{status}},res(),db)
 assert.equal((await patch('Publish')).code,400)
 assert.equal((await patch('Reviewed')).code,200)
 assert.equal((await patch('Remove')).code,200)
 assert.equal((await manageDemo(item,res(),db)).code,404)
 process.env.VERCEL_ENV='production'
 assert.equal((await demoInbox(req,res(),db)).code,404)
})
test('require explicit consent, file validation and bounded payloads',()=>{
 assert.equal(application({...sample,consent:false}),null)
 for(const files of [[],Array(6).fill(sample.files[0]),[{...sample.files[0],type:'application/pdf'}],[{...sample.files[0],data:'a'.repeat(2800001)}]])assert.equal(application({...sample,files}),null)
})
test('report flags contradictions and accounts for unreadable evidence',async()=>{
 const report=await reviewDocuments({...sample,files:[...sample.files,{name:'bad.pdf'}]},async f=>({text:Buffer.from(f.data,'base64').toString(),method:'text'}))
 assert.match(report,/Another network/)
 assert.match(report,/bad.pdf · Manual review/)
 assert.match(report,/1 of 2 files/)
})
