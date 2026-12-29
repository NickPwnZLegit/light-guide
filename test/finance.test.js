import test from 'node:test'
import assert from 'node:assert/strict'
import handler from '../api/questions.js'
import {scenario,amount,quote,walletPayment} from '../src/data/finance.js'
import {createInvoice} from '../lib/checkout.js'
import {recipient} from '../lib/donations.js'
import {reference} from '../src/data/context.js'
test('public money paths stay closed even when legacy question billing is enabled',async()=>{
 process.env.GUIDE_QUESTIONS_ENABLED='true'
 for(const action of ['prepare','submit','checkout','settle','stake','withdraw','swap','donate']){
  const res={setHeader(){},status(n){this.code=n;return this},json(data){this.data=data}}
  await handler({method:'POST',body:{action,enabled:true,admin:true},headers:{}},res)
  assert.equal(res.code,423);assert.equal(res.data.enabled,false);assert.equal(res.data.transaction,undefined)
 }
})
test('Mainnet checkout fails before wallet or invoice creation',async()=>{
 let calls=0
 await assert.rejects(walletPayment({request(){calls++}},{chainId:9200}))
 assert.equal(calls,0);assert.throws(()=>createInvoice({chainId:9200},'','chat'))
})
test('project approval and current payout ownership required independently',()=>{
 const entry={project:'pwnz',active:true,projectVerified:true,walletVerified:true,chainId:9200,reviewId:'test',wallet:'0x1111111111111111111111111111111111111111',expires:100}
 assert.equal(recipient('pwnz'),null)
 assert.equal(recipient('pwnz',{pwnz:entry},10),entry.wallet)
 for(const override of [{projectVerified:false},{walletVerified:false},{expires:10},{project:'other'},{chainId:1},{active:false},{wallet:'0x0000000000000000000000000000000000000000'}])
 assert.equal(recipient('pwnz',{pwnz:{...entry,...override}},10),null)
})
test('campaign, treasury and tipping conserve exact amounts',()=>{
 const r=scenario('campaign','1000',100)
 assert.equal(r.each,amount('9'));assert.equal(r.fee,amount('100'))
 const uneven=scenario('campaign','1.000000000000000019',3)
 assert.equal(uneven.each*3n+uneven.remainder+uneven.parts.reduce((a,b)=>a+b),uneven.total)
 assert.equal(scenario('tip','1',1).fee,0n)
 for(const bad of ['-1','0','1e10','NaN','.','0.0000000000000000001'])assert.throws(()=>amount(bad))
 assert.throws(()=>scenario('bounty','100',1.2))
})
test('swap model rejects empty pools and reports impact',()=>{
 assert.equal(quote(0,20,1),null);assert.equal(quote(10,20,10,0).out,10)
 assert.equal(quote(10,20,10,0).impact,50)
 assert.ok(quote(10,20,10).out<10)
})
test('donation context states restrictions and keeps gas distinct',()=>{
 const r=reference('Light Finance give — How does this work?')
 assert.match(r.summary,/separately/);assert.match(r.summary,/locked/)
})

import {projects} from '../src/data/projects.js'
import {createServer} from 'vite'
import React from 'react'
import {renderToStaticMarkup as render} from 'react-dom/server'

test('removed projects cannot open donation previews or receive payouts',async()=>{
 const excluded=['node-builder','orcalearn','orcamail','smart-contract-explainer']
 const previous=globalThis.location
 const server=await createServer({server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true},plugins:[{
  name:'guest',enforce:'pre',transform(code,id){
   if(id.endsWith('WalletContext.jsx')||id.endsWith('Badges.jsx'))return code.replace('createContext(null)','createContext({})')
  }
 }]})
 try{
  const Finance=(await server.ssrLoadModule('/src/components/Finance.jsx')).default
  const Detail=(await server.ssrLoadModule('/src/components/ProjectDetail.jsx')).default
  function give(id){
   globalThis.location={hash:'#finance/give/'+id}
   return render(React.createElement(Finance,{view:'give'}))
  }
  const picker=give('')
  for(const id of excluded){
   assert(!projects.some(p=>p.id===id))
   assert(!picker.includes('value="'+id+'"'))
   assert.equal(give(id),'')
   const record={project:id,active:true,projectVerified:true,walletVerified:true,chainId:9200,reviewId:'test',wallet:'0x1111111111111111111111111111111111111111',expires:100}
   assert.equal(recipient(id,{[id]:record},10),null)
  }
  for(const project of projects){
   const allowed=!excluded.includes(project.id)
   globalThis.location={hash:'#project/'+project.id+'/knowledge'}
   const page=render(React.createElement(Detail,{project,categories:[],section:'knowledge'}))
   assert.equal(page.includes('#finance/give/'+project.id),allowed,project.id)
   assert.equal(picker.includes('value="'+project.id+'"'),allowed,project.id)
   assert(page.includes('#project/'+project.id+'/qa'))
  }
  assert(give('pwnz').includes('DONATION PREVIEW'))
 }finally{globalThis.location=previous;await server.close()}
})
