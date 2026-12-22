import test from 'node:test';
import assert from 'node:assert/strict';
import {knowledge,rankEvidence,projectKnowledge} from '../lib/knowledge.js';
const project='light-of-hope-social',admin={address:'test-admin'};
function store(){
  const docs=new Map();let revision=0;
  return {get:async key=>docs.get(key),put:async(key,value,opts)=>{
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

import {developerEvidence} from '../lib/questions.js';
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
