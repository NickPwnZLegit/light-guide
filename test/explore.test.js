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

test('Home renders independent free and sponsored forms above Forge and shortcuts',async()=>{
 const server=await createServer({server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true},plugins:[{
  name:'guest',enforce:'pre',transform(code,id){
   if(id.endsWith('WalletContext.jsx')||id.endsWith('Badges.jsx'))return code.replace('createContext(null)','createContext({})')
  }
 }]})
 const previous=globalThis.location
 try{
  globalThis.location={hash:'#home'}
  const App=(await server.ssrLoadModule('/src/App.jsx')).default
  const html=renderToStaticMarkup(React.createElement(App)).split('<main')[1].split('</main>')[0]
  const positions=['home-intro','home-guide','Ask free Light Guide','home-lightchain','Ask sponsored chatbot','forge-preview','pins8'].map(x=>html.indexOf(x))
  assert(positions.every((n,i)=>n>=0&&(!i||positions[i-1]<n)),positions.join(','))
  assert.equal(html.split('<textarea').length-1,2)
  assert(html.includes('published permanently')&&html.includes('Public for 24 hours'))
  assert(!html.includes('Admin test'))
  for(const id of ['withdrawn-1','withdrawn-2','withdrawn-3','withdrawn-0']){
   globalThis.location.hash='#project/'+id+'/qa'
   const old=renderToStaticMarkup(React.createElement(App))
   assert(old.includes('Explore dApps'))
   assert(!old.includes('#project/'+id))
  }
  globalThis.location.hash='#activity'
  const feed=renderToStaticMarkup(React.createElement(App))
  assert(feed.includes('Community feed')&&!feed.includes('DIRECTORY UPDATE'))
 }finally{globalThis.location=previous;await server.close()}
})

import {isReviewedProject} from '../src/data/projects.js'
import {networks} from '../src/data/networks.js'
test('unreviewed records cannot be restored by refreshing the catalog',()=>{
 for(const listingType of ['lightchain-hub','developer-test','external']){
  assert.equal(isReviewedProject({networkId:'lightchain',listingType,id:'withdrawn-project'}),false)
 }
 assert.deepEqual(projects.filter(p=>p.listingType==='lightchain-hub').map(p=>p.id),networks[0].projectIds)
 assert.equal(projects.filter(p=>p.listingType==='developer-test').length,7)
})
