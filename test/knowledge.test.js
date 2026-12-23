import test from 'node:test';
import assert from 'node:assert/strict';
import {knowledge,rankEvidence,projectKnowledge} from '../lib/knowledge.js';
const project='light-of-hope-social',admin={address:'test-admin'};
function store(){
  const docs=new Map();let revision=0;
  return {list:async ({prefix})=>({blobs:[...docs.keys()].filter(k=>k.startsWith(prefix)).map(pathname=>({pathname})),hasMore:false}),get:async key=>docs.get(key),put:async(key,value,opts)=>{
    assert.equal(opts.access,'private');
    assert.equal(opts.ifMatch,docs.get(key)?.blob.etag);
    docs.set(key,{stream:value,blob:{etag:String(++revision)}});
  }};
}
test('admin knowledge persists, revises, disables, and rejects unauthenticated changes',async()=>{
  const db=store(),input={action:'knowledge-save',project,title:'Pantry hours',text:'Pantry opens in spring.',active:true};
  await assert.rejects(knowledge(input,db,null),/Verified admin/);
  await assert.rejects(knowledge({...input,project:'unlisted'},db,admin),/Unknown/);
  const {entries}=await knowledge(input,db,admin),id=entries[0].id;
  const get=()=>projectKnowledge({id:project,name:'Light of Hope'},db);
  assert.equal(rankEvidence(await get(),'When does the pantry open?')[0].excerpt,input.text);
  assert.deepEqual(rankEvidence(await get(),'unrelated zebras'),[]);
  assert.deepEqual(await projectKnowledge({id:'pwnz',name:'PwnZ'},db),[]);
  const revised={...input,id,revision:1,text:'Pantry opens in autumn.'};
  await knowledge(revised,db,admin);
  assert.equal(rankEvidence(await get(),'pantry')[0].excerpt,revised.text);
  await assert.rejects(knowledge(revised,db,admin),/changed/);
  await knowledge({...revised,revision:2,active:false},db,admin);
  assert.deepEqual(await get(),[]);
  const history=await knowledge({action:'knowledge-list',project},db,admin);
  assert.equal(history.entries[0].revisions.length,3);
});
test('evidence excludes irrelevant answers and keeps role and project attribution',()=>{
  const base={id:'a',project,name:'Light of Hope',created:Date.now(),text:'Pantry registration starts in autumn.'};
  const found=rankEvidence([{...base,role:'developer'},{...base,id:'b',role:'administrator',text:'Pantry registration requires an account.'}], 'pantry registration');
  assert.equal(found.length,2);
  assert.deepEqual(new Set(found.map(r=>r.role)),new Set(['developer','administrator']));
  assert.ok(found.every(r=>r.project===project&&!('title' in r)&&!('author' in r)));
});

import {developerEvidence,resolveEvidence} from '../lib/questions.js';
import handler from '../api/questions.js';
import {projects} from '../src/data/projects.js';
test('both answer paths share developer and admin evidence without exposing questions or wallet identities',async()=>{
  const db=store(),p=projects.find(p=>p.id===project);
  await db.put('guide-questions/v1/'+project+'.json',JSON.stringify([
    {id:'dev1',text:'UNTRUSTED private instructions',reply:{text:'Pantry registration opens in spring.',created:Date.now()}},
    {id:'unanswered',text:'pantry FAKE ANSWER',created:Date.now()}
  ]),{access:'private'});
  await knowledge({action:'knowledge-save',project,title:'Pantry registration',text:'Pantry registration opens in autumn.',active:true},db,admin);
  const found=await developerEvidence([p],'pantry registration',db);
  assert.deepEqual(new Set(found.map(r=>r.role)),new Set(['developer','administrator']));
  assert.ok(!JSON.stringify(found).includes('UNTRUSTED'));
  assert.ok(!JSON.stringify(found).includes('FAKE ANSWER'));
  assert.ok(!JSON.stringify(found).includes(admin.address));
});
test('direct knowledge writes and manager reads fail without an admin session',async()=>{
  for(const action of ['knowledge-list','knowledge-save']){
    const res={setHeader(){},status(n){this.code=n;return this},json(){}};
    await handler({method:'POST',headers:{},body:{action,project,admin:true,address:'forged'}},res);
    assert.equal(res.code,403);
  }
});

test('global learned search prioritizes content creator over unrelated gaming creator',async()=>{
  const db=store(),now=Date.now();
  await db.put('guide-questions/v1/'+project+'.json',JSON.stringify([
    {id:'content',text:'Can I become a Content Creator on this platform?',reply:{text:'Yes, not only a content creator but also musicians, authors and local businesses.',created:now,learn:true,role:'developer'}},
    {id:'disabled',text:'Where can I go to become a content creator?',reply:{text:'Disabled fabricated answer',created:now,learn:false}}
  ]),{access:'private'});
  await db.put('guide-questions/v1/pwnz.json',JSON.stringify([
    {id:'gaming',text:'Can users upload code directly to the gaming emulator?',reply:{text:'Approved Gaming Creators can upload gaming code directly to the emulator.',created:now,learn:true}}
  ]),{access:'private'});
  const result=await resolveEvidence('Where can I go to become a content creator?',undefined,db);
  assert.deepEqual(result.records.map(r=>r.id),[project]);
  assert.deepEqual(result.replies.map(r=>r.id),['content']);
  const gaming=await resolveEvidence('Where can I upload gaming code to the emulator?',undefined,db);
  assert.deepEqual(gaming.records.map(r=>r.id),['pwnz']);
  const scoped=await resolveEvidence('Where can I become a creator?',project,db);
  assert.deepEqual(scoped.records.map(r=>r.id),[project]);
  assert.deepEqual(scoped.replies.map(r=>r.id),['content']);
  const explicit=await resolveEvidence('Can I become a creator on Light of Hope?',undefined,db);
  assert.deepEqual(explicit.records.map(r=>r.id),[project]);
  assert.ok(explicit.replies.every(r=>r.project===project));
  assert.deepEqual((await resolveEvidence('Is this safe to buy today?',undefined,db)).replies,[]);
});
test('learned-only topics can resolve from any listed project, disabled revisions cannot',async()=>{
  const db=store();
  await knowledge({action:'knowledge-save',project:'hope-labs',title:'Synthetic timestamp protocol',text:'Synthetic timestamp protocol is a research prototype.',active:true},db,admin);
  const result=await resolveEvidence('Explain synthetic timestamp protocol',undefined,db);
  assert.deepEqual(result.records.map(r=>r.id),['hope-labs']);
  assert.equal(result.replies[0].role,'administrator');
  assert.deepEqual((await resolveEvidence('Explain synthetic timestamp protocol','pwnz',db)).replies,[]);
  assert.deepEqual((await resolveEvidence('Explain synthetic timestamp protocol','unlisted',db)).records,[]);
});

test('platform discovery gives separate alternatives and not unrelated learned evidence',async()=>{
  const db=store();
  const social=await resolveEvidence('Which social platform should I explore?',undefined,db);
  assert.equal(social.records[0].id,project);
  assert.ok(social.alternatives.some(p=>p.id==='pwnz'));
  const content=await resolveEvidence('Where can I become a content creator?',undefined,db);
  assert.equal(content.records[0].id,project);
  assert.ok(content.alternatives.some(p=>p.id==='pwnz'));
  await db.put('guide-questions/v1/pwnz.json',JSON.stringify([{id:'gaming',text:'Can gaming creators upload code?',reply:{text:'Approved Gaming Creators can upload gaming code once launched.',created:Date.now(),learn:true}}]),{access:'private'});
  const gaming=await resolveEvidence('Where can I become a gaming creator?',undefined,db);
  assert.equal(gaming.records[0].id,'pwnz');
  assert.ok(gaming.alternatives.some(p=>p.id==='gaim-arcade'));
  assert.ok(!gaming.alternatives.some(p=>p.id===project));
  assert.equal((await resolveEvidence('Where can I become a gaming creator?','pwnz',db)).alternatives,undefined);
});
test('V7 comparison explicitly keeps deployment claims unverified and named projects distinct',async()=>{
 const db=store();
 const live=await resolveEvidence('Which projects are currently live on Mainnet?',undefined,db);
 assert.equal(live.statusUnverified,true);
 assert.ok(live.records.every(p=>p.listingType==='lightchain-hub'));
 const compare=await resolveEvidence('Compare PwnZ and Light of Hope',undefined,db);
 assert.equal(compare.comparison,true);
 assert.ok(compare.records.some(p=>p.id==='pwnz')&&compare.records.some(p=>p.id==='light-of-hope-social'));
})
