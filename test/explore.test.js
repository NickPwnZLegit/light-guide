import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {projects} from '../src/data/projects.js'
import {publicDiscussions} from '../lib/questions.js'

test('Explore lists only Hub projects with direct project and Q&A routes',async()=>{
 const server=await createServer({server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true}})
 try{
  const {default:Explore,filterDirectory}=await server.ssrLoadModule('/src/components/Explore.jsx')
  const filters={query:'',category:'',order:'hub'}
  const html=renderToStaticMarkup(React.createElement(Explore,{filters}))
  for(const p of projects){
   for(const end of ['','/qa'])assert.equal(html.includes('href="#project/'+p.id+end+'"'),p.listingType==='lightchain-hub',p.id)
  }
  assert.equal(filterDirectory({...filters,query:'FILAMENT'}).some(p=>p.id==='filament'),true)
  assert.equal(filterDirectory({...filters,query:'no-such-dapp-999'}).length,0)
 }finally{await server.close()}
})
test('all project discussions include unanswered and answered records with pagination and no private fields',async()=>{
 const items=Array.from({length:12},(_,i)=>({id:String(i),created:i,text:'Question',payment:'secret',authorKey:'secret'}))
 items[0].reply={text:'Answer',created:99,learn:false}
 const db={list:async()=>({blobs:[{pathname:'guide-questions/v1/pwnz.json'}]}),get:async()=>({stream:JSON.stringify(items)})}
 const first=await publicDiscussions(db)
 assert.equal(first.rows.length,10)
 assert.equal(first.rows[0].answer,'Answer')
 assert.equal(first.rows[1].answer,null)
 assert(!JSON.stringify(first).includes('secret'))
 const second=await publicDiscussions(db,first.cursor)
 assert.equal(second.cursor,null)
 assert.equal(new Set([...first.rows,...second.rows].map(r=>r.id)).size,12)
})
