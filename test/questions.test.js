import test from 'node:test';
import assert from 'node:assert/strict';
import {Wallet} from 'ethers';
import {questions,developerEvidence} from '../lib/questions.js';
import {wordCount,validQuestion,replyMessage} from '../src/data/questions.js';
import {projects} from '../src/data/projects.js';

const wallet=Wallet.createRandom(),dev=Wallet.createRandom(),next=Wallet.createRandom();
const project='light-of-hope-social';
const env={GUIDE_DEFAULT_DEV:dev.address,VERCEL_URL:'guide.example'};
function store(){
  const docs=new Map();
  return {
    async get(key){const row=docs.get(key);return row && {stream:row.value,blob:{etag:row.etag}};},
    async put(key,value,options){
      assert.equal(options.access,'private');
      assert.equal(options.ifMatch,docs.get(key)?.etag);
      docs.set(key,{value,etag:String(Date.now())});
    }
  };
}
test('all directory pages are public, payments fail closed and word cap is enforced',async()=>{
  const db=store();
  for(const p of projects) {
    const board=await questions({action:'list',project:p.id},db,env);
    assert.equal(board.enabled,false);
    assert.equal(board.owner,dev.address);
  }
  assert.equal(wordCount(' first\nsecond  '),2);
  assert.ok(validQuestion('a '.repeat(250)));
  assert.ok(!validQuestion('a '.repeat(251)));
  for (const action of ['prepare','submit']) {
    await assert.rejects(questions({project,action,text:'question'},db,env),/paused/);
    await assert.rejects(questions({project,action,text:'a '.repeat(251)},db,env),/250/);
  }
  await assert.rejects(questions({project:'unlisted',action:'list'},db,env),/Unknown/);
});
test('mock payment requires exact payer, project, question and fee, retries are idempotent',async()=>{
  const db=store();
  const config={...env,GUIDE_QUESTIONS_ENABLED:'true',GUIDE_QUESTION_TREASURY:next.address};
  const input={project,action:'prepare',wallet:wallet.address,text:'When will the pantry open?'};
  const txHash='0x'+'ab'.repeat(32);
  const results={eth_chainId:'0x23f0',eth_getCode:'0x',eth_blockNumber:'0x12',
    eth_getTransactionReceipt:{status:'0x1',transactionHash:txHash,blockHash:'block',blockNumber:'0x10'}};
  const rpc=async method=>results[method];
  const {transaction,salt}=await questions(input,db,config,rpc);
  assert.equal(BigInt(transaction.value),100000000000000n);
  const tx=results.eth_getTransactionByHash={...transaction,chainId:'0x23f0',input:transaction.data,hash:txHash,blockHash:'block'};
  const submit={...input,action:'submit',txHash,salt};
  for(const changes of [{project:'pwnz'},{wallet:dev.address},{text:'another question'}])
    await assert.rejects(questions({...submit,...changes},db,config,rpc),/does not match/);
  tx.value='0x1';
  await assert.rejects(questions(submit,db,config,rpc),/does not match/);
  tx.value=transaction.value;
  for(let i=0;i<2;i++){
    const board=await questions(submit,db,config,rpc);
    assert.equal(board.threads.length,1);
    assert.ok(!JSON.stringify(board).includes(txHash));
  }
});
test('only assigned developer can reply free after handoff, only reply becomes AI evidence',async()=>{
  const db=store();
  const text='Pantry registration is planned for spring.';
  const issued=Date.now(),id='123';
  await db.put('guide-questions/v1/'+project+'.json',JSON.stringify([{id,text:'UNTRUSTED',created:issued}]),{access:'private'});
  const sign=async signer=>({action:'reply',project,id,text,issued,signature:await signer.signMessage(replyMessage('https://guide.example',project,id,text,issued))});
  const config={...env,GUIDE_PROJECT_DEVS:JSON.stringify({[project]:next.address})};
  await assert.rejects(questions(await sign(wallet),db,env),/assigned/);
  await assert.rejects(questions(await sign(dev),db,config),/assigned/);
  await assert.rejects(questions({...await sign(next),text:'modified'},db,config),/assigned/);
  const records=projects.filter(p=>p.id===project);
  assert.deepEqual(await developerEvidence(records,'pantry',db),[]);
  await questions(await sign(next),db,config);
  assert.equal((await questions({project,action:'list'},db,config)).threads[0].reply.text,text);
  const evidence=await developerEvidence(records,'pantry',db);
  assert.equal(evidence[0].excerpt,text);
  assert.ok(!JSON.stringify(evidence).includes('UNTRUSTED'));
  assert.deepEqual(await developerEvidence([{id:'pwnz'}],'pantry',db),[]);
});
test('wallet inbox filters answered threads and respects project reassignment',async()=>{
  const db=store();
  const paths=[project,'pwnz'].map(id=>'guide-questions/v1/'+id+'.json');
  db.list=async()=>({blobs:paths.map(pathname=>({pathname}))});
  for (const path of paths) await db.put(path,JSON.stringify([
    {id:'old',created:1,text:'First',payment:'hidden'},
    {id:'done',created:2,text:'Answered',reply:{text:'Yes'}},
    {id:'new',created:3,text:'Latest'}
  ]),{access:'private'});
  const inbox=who=>questions({action:'inbox',wallet:who.address},db,{...env,GUIDE_PROJECT_DEVS:JSON.stringify({pwnz:next.address})});
  assert.deepEqual((await inbox(dev)).items.map(r=>[r.project,r.id,r.payment]),[[project,'new',undefined],[project,'old',undefined]]);
  assert.deepEqual((await inbox(next)).items.map(r=>r.project),['pwnz','pwnz']);
  assert.equal((await inbox(wallet)).assigned,false);
});
test('inbox counts each confirmed question once even after a free reply',async()=>{
 const db=store(),path='guide-questions/v1/'+project+'.json';
 db.list=async()=>({blobs:[{pathname:path}]});
 const row={payment:'0x'+'ab'.repeat(32),created:100,reply:{text:'Answer'}};
 await db.put(path,JSON.stringify([row,row]),{access:'private'});
 const board=await questions({action:'inbox',wallet:dev.address},db,env);
 assert.equal(board.rewards[0].project,project);
 assert.equal(board.rewards[0].count,1);
 assert.equal(board.rewards[0].earned,'97500000000000');
 assert.equal(board.items.length,0);
});

import handler from '../api/questions.js';
test('free admin questions require server authorization, respect limits, never charge and cannot duplicate',async()=>{
  const db=store();
  const input={action:'admin-post',project,text:'What is planned?',requestId:crypto.randomUUID(),admin:true,address:dev.address};
  const res={setHeader(){},status(n){this.code=n;return this},json(){}};
  await handler({method:'POST',headers:{},body:input},res);
  assert.equal(res.code,403);
  await assert.rejects(questions(input,db,env),/Verified admin/);
  const post=body=>questions(body,db,env,()=>assert.fail('unexpected payment'),{address:dev.address});
  await assert.rejects(post({...input,text:'word '.repeat(251)}),/250/);
  await post(input);
  const board=await post(input);
  assert.equal(board.enabled,false);
  assert.equal(board.threads.length,1);
  assert.equal(board.threads[0].adminPost,true);
  db.list=async()=>({blobs:[{pathname:'guide-questions/v1/'+project+'.json'}]});
  const inbox=await questions({action:'inbox',wallet:dev.address},db,env);
  assert.equal(inbox.items.length,1);
  assert.ok(inbox.rewards.every(pool=>pool.count===0));
});


test('inline learning preference is signed, public-only answers stay out of evidence, admin role is server verified',async()=>{
  const db=store(),path='guide-questions/v1/'+project+'.json';
  await db.put(path,JSON.stringify(['a','b','c'].map(id=>({id,text:'pantry question',created:Date.now()}))),{access:'private'});
  const issued=Date.now(),text='Pantry public answer.';
  const signed=async(id,learn)=>({action:'reply',project,id,text,issued,learn,signature:await dev.signMessage(replyMessage('https://guide.example',project,id,text,issued,learn))});
  await assert.rejects(questions({...await signed('a',false),learn:true},db,env),/assigned/);
  await questions(await signed('a',false),db,env);
  assert.equal((await questions({action:'list',project},db,env)).threads[0].reply.learn,false);
  const records=projects.filter(p=>p.id===project);
  assert.deepEqual(await developerEvidence(records,'pantry',db),[]);
  await questions(await signed('b',true),db,env);
  const input={action:'admin-reply',project,id:'c',text:'Pantry admin update.',learn:true};
  const res={setHeader(){},status(n){this.code=n;return this},json(){}};
  await handler({method:'POST',headers:{},body:input},res);assert.equal(res.code,403);
  await assert.rejects(questions(input,db,env),/Verified admin/);
  await questions(input,db,env,undefined,{address:next.address});
  const evidence=await developerEvidence(records,'pantry',db);
  assert.deepEqual(new Set(evidence.map(r=>r.role)),new Set(['developer','administrator']));
  assert.ok(!evidence.some(r=>r.id==='a'));
  assert.equal((await questions({action:'list',project},db,env)).threads.length,3);
});

import {filterThreads} from '../src/data/questions.js';
test('Q&A filters search question and answer text together, with status and project name',()=>{
  const rows=[{id:'1',text:'Token info',reply:{text:'Mainnet gas'}},{id:'2',text:'Gas question',name:'PwnZ'},{id:'3',text:'Other'}];
  assert.deepEqual(filterThreads(rows,'gas','answered').map(r=>r.id),['1']);
  assert.deepEqual(filterThreads(rows,'pwnz gas','unanswered').map(r=>r.id),['2']);
  assert.deepEqual(filterThreads(rows,'token mainnet').map(r=>r.id),['1']);
  assert.deepEqual(filterThreads(rows,'missing'),[]);
});

test('every reviewed Hub dApp allows signed free questions and rejects guest writes',async()=>{
 const db=store()
 const hub=projects.filter(p=>p.listingType==='lightchain-hub')
 assert.ok(hub.length>0)
 for(const {id} of hub){
   const prompt={project:id,action:'community-post',requestId:crypto.randomUUID(),text:'Which features are available?'}
   await assert.rejects(questions(prompt,db,{}),/Free posting/)
   await questions(prompt,db,{},undefined,null,wallet.address)
   const board=await questions({project:id,action:'list'},db,{})
   assert.equal(board.enabled,false)
   assert.equal(board.threads[0].text,prompt.text)
   assert.ok(!JSON.stringify(board).includes(wallet.address))
 }
})
