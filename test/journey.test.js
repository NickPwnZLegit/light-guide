import test from 'node:test';
import assert from 'node:assert/strict';
import {Wallet} from 'ethers';
import {journey,recordQuestion,verifyTestnet,publicPassportFor} from '../lib/journey.js';
import handler from '../api/badges.js';
import {projects} from '../src/data/projects.js';
process.env.BLOB_READ_WRITE_TOKEN='journey-test';
const a=Wallet.createRandom().address,b=Wallet.createRandom().address,admin={address:b};
function mock(){const rows=new Map();return {rows,get:async p=>rows.get(p),list:async({prefix})=>({blobs:[...rows.keys()].filter(p=>p.startsWith(prefix)).map(pathname=>({pathname})),hasMore:false}),put:async(p,v,o)=>{const prev=rows.get(p);if(prev)assert.equal(o.ifMatch,prev.blob.etag);assert.equal(o.access,'private');rows.set(p,{stream:v,blob:{etag:String((Number(prev?.blob.etag)||0)+1)}})}}}
const run=(db,action,body={},wallet=a,role=null,now=Date.now())=>journey({action,...body},db,wallet,role,now);
test('wallet passport is implicit, private by default and public view excludes wallet, balance and contribution text',async()=>{
 const db=mock(),me=await run(db,'v5-me');
 assert.equal(me.public,false);assert.equal(me.xp,0);assert.equal(me.quests[0].answer,undefined);
 await assert.rejects(run(db,'v5-public',{id:me.id},null),/private/);
 await run(db,'v5-profile',{name:'Explorer',bio:'My bio',avatar:'moon',public:true});
 assert.equal(await publicPassportFor(db,a),me.id);
 const pub=await run(db,'v5-public',{id:me.id},null);
 assert.equal(pub.name,'Explorer');assert.ok(!JSON.stringify(pub).includes(a));
 assert.equal((await run(db,'v5-me',{},b)).name,'Light Explorer');
 assert.equal((await run(db,'v5-board',{},null)).entries.length,1);
 await run(db,'v5-profile',{name:'Explorer',bio:'',avatar:'moon',public:false});
 assert.equal((await run(db,'v5-board',{},null)).entries.length,0);
 await assert.rejects(run(db,'v5-public',{id:me.id},null),/private/);
});
test('server-recorded questions award bounded XP and streaks while not retaining question text',async()=>{
 const db=mock(),now=Date.UTC(2026,11,23);
 for(let d=0;d<7;d++)for(let i=0;i<6;i++){await recordQuestion(db,a,'Distinct question '+i,now+d*86400000);await recordQuestion(db,a,'Distinct question '+i,now+d*86400000)}
 const me=await run(db,'v5-me',{},a,null,now+6*86400000);
 assert.equal(me.total,35);assert.equal(me.xp,10+7*25+200);assert.ok(me.badges.includes('Weekly Streak'));
 assert.ok(!JSON.stringify([...db.rows]).includes('Distinct question'));
});
test('quests are bounded, correct answer only, once per wallet and project exploration distinct',async()=>{
 const db=mock();
 for(let i=0;i<5;i++){await run(db,'v5-explore',{project:projects[i].id});await run(db,'v5-explore',{project:projects[i].id})}
 assert.equal((await run(db,'v5-me')).xp,50);
 await run(db,'v5-quiz',{id:'network-basics',choice:0});
 assert.equal((await run(db,'v5-me')).xp,50);
 for(const [id,choice] of [['network-basics',1],['wallet-safety',2],['directory-literacy',0]]){await run(db,'v5-quiz',{id,choice});await run(db,'v5-quiz',{id,choice})}
 assert.equal((await run(db,'v5-me')).xp,800);
 await assert.rejects(run(db,'v5-quest-create',{project:projects[0].id,title:'Question',prompt:'Question?',options:['A','B','C'],answer:0}),/Administrator/);
 await run(db,'v5-quest-create',{project:projects[0].id,title:'Question',prompt:'Question?',options:['A','B','C'],answer:0},b,admin);
 const me=await run(db,'v5-me');assert.equal(me.quests.length,4);assert.ok(me.quests.every(q=>!('answer'in q)));
});
test('contributions require administrator review, do not publish private text and award exactly once',async()=>{
 const db=mock(),text='A reproducible issue reported with sufficient detail.';
 const me=await run(db,'v5-contribute',{project:projects[0].id,kind:'bug',text});
 assert.equal(me.xp,0);assert.equal(me.submissions[0].status,'pending');
 await assert.rejects(run(db,'v5-review-list'),/Administrator/);
 const q=await run(db,'v5-review-list',{},b,admin);
 await assert.rejects(run(db,'v5-review',{passport:me.id,id:q.items[0].id,status:'accepted'}),/Administrator/);
 await run(db,'v5-review',{passport:me.id,id:q.items[0].id,status:'accepted'},b,admin);
 assert.equal((await run(db,'v5-me')).xp,250);
 await assert.rejects(run(db,'v5-review',{passport:me.id,id:q.items[0].id,status:'accepted'},b,admin),/Already reviewed/);
});
test('testnet proof requires correct chain, wallet, transaction hash, successful finalized receipt',async()=>{
 const h='0x'+'a'.repeat(64);
 const rpc=async m=>m==='eth_chainId'?'0x2008':m==='eth_getTransactionReceipt'?{status:'0x1',from:a,transactionHash:h,blockNumber:'0x12'}:{number:'0x13'};
 assert.equal(await verifyTestnet(a,h,rpc),true);
 await assert.rejects(verifyTestnet(b,h,rpc),/No finalized/);
 await assert.rejects(verifyTestnet(a,h,async m=>m==='eth_chainId'?'0x1':rpc(m)),/No finalized/);
});
test('passport write API denies anonymous attempts, payment not enabled by passport',async()=>{
 const res={setHeader(){},status(n){this.code=n;return this},json(){}};
 await handler({method:'POST',headers:{},body:{action:'v5-profile',wallet:a,public:true}},res);
 assert.equal(res.code,403);
});
test('Academy grades on server, caps attempts and awards each course and monthly goal once',async()=>{
 const db=mock(),take=(id,choice)=>run(db,'v5-course',{id,choice})
 for(let i=0;i<3;i++)assert.equal((await take('wallet',1)).xp,0)
 await assert.rejects(take('wallet',0),/attempts/)
 await take('intro',1)
 assert.equal((await take('intro',1)).xp,75)
 const me=await take('blocks',2),id=me.season[1].id
 assert.equal(me.certificates.length,2)
 assert.equal((await run(db,'v5-claim',{id})).xp,250)
 await assert.rejects(run(db,'v5-claim',{id}),/claimed/)
})
test('weekly challenge counts distinct projects, resets and accepts revisits',async()=>{
 const db=mock(),visit=(i,t)=>run(db,'v5-explore',{project:projects[i].id},a,null,t)
 await visit(0);await visit(1);assert.equal((await visit(1)).season[0].count,2)
 const id=(await visit(2)).season[0].id
 assert.equal((await run(db,'v5-claim',{id})).xp,50)
 assert.equal((await visit(0,Date.now()+7*86400000)).season[0].count,1)
})
test('feed consent, project following, staff publishing and privacy',async()=>{
 const db=mock(),project=projects[0].id,post={project,text:'Welcome',kind:'Update'}
 const feed=()=>run(db,'v5-activity',{},b)
 await assert.rejects(run(db,'v5-announce',post),/Administrator/)
 await assert.rejects(run(db,'v5-stats'),/Administrator/)
 await run(db,'v5-announce',post,b,admin)
 await run(db,'v5-preference',{key:'following',value:true,project})
 assert.equal((await run(db,'v5-stats',{},b,admin)).stats[0].followers,1)
 await run(db,'v5-course',{id:'intro',choice:1})
 const opt=()=>run(db,'v5-preference',{key:'share',value:true})
 await assert.rejects(opt(),/public/)
 const profile={name:'Test',avatar:'moon',public:true}
 await run(db,'v5-profile',profile)
 assert.equal((await feed()).feed.length,1)
 await opt()
 assert.equal((await feed()).community,75)
 assert.equal((await feed()).feed.length,2)
 await run(db,'v5-profile',{...profile,public:false})
 assert.equal((await feed()).community,0)
 assert.equal((await feed()).feed.length,1)
})
test('V7 reviewed contributions become project-scoped knowledge and award XP exactly once',async()=>{
 const db=mock(),project=projects[0].id;
 const input={kind:'correction',project,title:'Creator upload',text:'Only approved creators can upload.',source:'https://example.com/public'};
 const me=await run(db,'v7-submit',input);
 assert.equal(me.xp,0);
 const item=me.submissions[0];
 const review={passport:me.id,id:item.id,status:'accepted',title:input.title,text:input.text,source:input.source};
 await assert.rejects(run(db,'v7-review',review),/Administrator/);
 await assert.rejects(run(db,'v7-review-list'),/Administrator/);
 assert.equal((await run(db,'v7-metrics',{},null)).approved,0);
 const pending=await run(db,'v7-review-list',{},b,admin);assert.equal(pending.items.length,1);
 await run(db,'v7-review',review,b,admin);
 assert.equal((await run(db,'v5-me')).xp,25);
 assert.equal((await run(db,'v7-metrics',{},null)).approved,1);
 assert.equal((await run(db,'v7-metrics',{},null)).coverage[0].knowledge,1);
 await assert.rejects(run(db,'v7-review',review,b,admin),/Already reviewed/);
 const {projectKnowledge}=await import('../lib/knowledge.js');
 const learned=await projectKnowledge(projects[0],db);
 assert.equal(learned[0].source,input.source);
 assert.equal(learned[0].text,input.text);
 assert.equal((await projectKnowledge(projects[1],db)).length,0);
 const publicStats=JSON.stringify(await run(db,'v7-metrics',{},null));
 assert.ok(!publicStats.includes(item.text)&&!publicStats.includes(me.id));
})
test('V7 reports cannot bypass verification or publish via legacy review',async()=>{
 const db=mock(),project=projects[0].id;
 const me=await run(db,'v7-submit',{project,kind:'gap',title:'Missing details',text:'Please explain the project feature.'});
 const review={passport:me.id,id:me.submissions[0].id,status:'accepted'};
 await assert.rejects(run(db,'v5-review',review,b,admin),/not found/);
 await run(db,'v7-review',review,b,admin);
 assert.equal((await run(db,'v5-me')).xp,0);
 assert.equal((await run(db,'v7-metrics',{},null)).evaluated,1);
 assert.equal((await run(db,'v7-metrics',{},null)).coverage[0].knowledge,0);
 await assert.rejects(run(db,'v7-submit',{project,kind:'knowledge',title:'Bad source',text:'Some public information',source:'javascript:alert(1)'}),/HTTPS/);
})
test('V7 tutor detects a missed course and clears it on completion',async()=>{
 const db=mock();
 assert.deepEqual((await run(db,'v5-course',{id:'intro',choice:0})).needsPractice,['intro']);
 assert.deepEqual((await run(db,'v5-course',{id:'intro',choice:1})).needsPractice,[]);
})

import {questions} from '../lib/questions.js'
test('project feed includes public answers without needing a preview developer assignment',async()=>{
 const db=mock(),project=projects[0].id
 const row={text:'Can I join?',id:'thread-one',payment:'private-payment',reply:{text:'Yes, you can join.',role:'administrator',learn:false,created:1}}
 db.rows.set('guide-questions/v1/'+project+'.json',{stream:JSON.stringify([row]),blob:{etag:'1'}})
 const board=await questions({project,action:'list'},db,{})
 assert.equal(board.owner,null)
 assert.equal(board.enabled,false)
 assert.equal(board.threads[0].reply.text,row.reply.text)
 const item=(await run(db,'v5-activity',{brief:true})).feed.find(x=>x.kind==='Answer')
 assert.equal(item.answer,row.reply.text)
 assert.equal(item.id,row.id)
 assert.equal(item.author,'Administrator')
 assert.equal(JSON.stringify(item).includes(row.payment),false)
})

test('delisted projects disappear from existing passports and feeds without changing stored XP',async()=>{
 const db=mock(),project=projects[0].id
 const me=await run(db,'v5-preference',{key:'following',project,value:true})
 const file=db.rows.get('guide-journey/v1/passports/'+me.id+'.json')
 const state=JSON.parse(file.stream)
 state.xp=425
 state.following.push('orcalearn')
 state.explored=['orcamail']
 state.favorites=['node-builder',project]
 file.stream=JSON.stringify(state)
 const before=file.stream
 await run(db,'v5-announce',{project,text:'Current news',kind:'Update'},b,admin)
 const posts=[...db.rows.values()].find(f=>f.stream.includes('Current news'))
 posts.stream=JSON.stringify([...JSON.parse(posts.stream),{project:'smart-contract-explainer',text:'Archived news',kind:'Update'}])
 const profile=await run(db,'v5-me')
 assert.deepEqual(profile.following,[project])
 assert.deepEqual(profile.favorites,[project])
 assert.deepEqual(profile.explored,[])
 assert.equal(profile.xp,425)
 assert.deepEqual((await run(db,'v5-activity')).feed.map(f=>f.text),['Current news'])
 assert.equal(file.stream,before)
})
