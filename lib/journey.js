import {contributionTypes} from '../src/data/learning.js';
import {publishContribution,validSource} from './knowledge.js';
import {courses} from '../src/data/academy.js';
import {createHmac,randomUUID} from 'node:crypto';
import {getAddress} from 'ethers';
import {projects} from '../src/data/projects.js';

const prefix='guide-journey/v1/passports/';
const questsPath='guide-journey/v1/quests.json';
const privateRead={access:'private',useCache:false};
const day=now=>new Date(now).toISOString().slice(0,10);
const week=now=>{const d=new Date(now);d.setUTCHours(0,0,0,0);d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return day(d)};
const hash=v=>createHmac('sha256',process.env.BLOB_READ_WRITE_TOKEN).update('journey-v1:'+v).digest('hex');
const fail=(n,m)=>{throw Object.assign(Error(m),{publicStatus:n})};
const validId=id=>typeof id==='string'&&/^[a-f0-9]{64}$/.test(id);
const validProject=id=>projects.some(p=>p.id===id);
export const passportId=address=>hash(getAddress(address));
const clean=(s,max)=>typeof s==='string'?s.trim().slice(0,max):'';
const avatars=['star','moon','compass','shield','spark','gem'];
const defaultState=()=>({profile:{name:'Light Explorer',bio:'',avatar:'star',public:false},xp:0,earned:{},explored:[],questions:{day:'',seen:[],streak:0,best:0,last:'',total:0},submissions:[],attempts:{},period:{week:'',weekXP:0,month:'',monthXP:0}});
const builtin=[
 {id:'network-basics',project:'lcai-faucet',title:'Network Navigator',prompt:'Which chain ID belongs to Lightchain Testnet?',options:['9200','8200','1'],answer:1,xp:50},
 {id:'wallet-safety',project:'lightvault',title:'Wallet Safety',prompt:'What should you never share with a website or another person?',options:['Public wallet address','A public transaction hash','Recovery phrase'],answer:2,xp:50},
 {id:'directory-literacy',project:'lightapps',title:'Directory Explorer',prompt:'Does a directory listing guarantee that a project is safe?',options:['No, verify evidence independently','Yes, always','Only from its name'],answer:0,xp:50}
];
async function read(storage,path,fallback){const f=await storage.get(path,privateRead);return {data:f?await new Response(f.stream).json():fallback,file:f}}
async function mutate(storage,path,initial,fn){
 for(let i=0;i<5;i++){const {data,file}=await read(storage,path,initial());const value=await fn(data);
 if(value===false)return data;
 if(file&&!file.blob.etag)throw Error('Missing version');
 try{await storage.put(path,JSON.stringify(data),{access:'private',addRandomSuffix:false,...(file?{ifMatch:file.blob.etag}:{allowOverwrite:false})});return data}
 catch(e){if(i===4)throw e}}
}
function award(state,id,xp,now){
 if(state.earned[id])return false;
 state.earned[id]={xp,date:day(now)};
 state.xp+=xp;
 const w=week(now),m=day(now).slice(0,7);
 if(state.period.week!==w){state.period.week=w;state.period.weekXP=0}
 if(state.period.month!==m){state.period.month=m;state.period.monthXP=0}
 state.period.weekXP+=xp;state.period.monthXP+=xp;return true;
}
export async function recordQuestion(storage,address,text,now=Date.now()){
 const q=clean(text,4000).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 if(!q)return;
 const id=passportId(address);
 return mutate(storage,prefix+id+'.json',defaultState,s=>{
 const today=day(now),p=s.questions;
 if(p.day!==today){p.day=today;p.seen=[]}
 const fingerprint=hash(q);
 if(p.seen.includes(fingerprint)||p.seen.length>=5)return false;
 p.seen.push(fingerprint);p.total++;
 if(p.total===1)award(s,'first-question',10,now);
 if(p.seen.length===5){
 const yesterday=day(now-86400000);
 p.streak=p.last===yesterday?p.streak+1:1;p.last=today;p.best=Math.max(p.best,p.streak);
 if(p.best>=7)award(s,'weekly-streak',200,now);
 if(p.total>=100)award(s,'light-scholar',100,now);
 }
 // A bounded daily XP award; no per-question history beyond the current day.
 if(p.seen.length===5){const old=Object.keys(s.earned).filter(k=>k.startsWith('daily:'));for(const k of old)delete s.earned[k];award(s,'daily:'+today,25,now)}
 });
}
function awards(s){const a=[];const e=s.earned;
 for(const c of courses)if(e['course:'+c.id])a.push(c.badge);
 for(const k of Object.keys(e))if(k.startsWith('month-'))a.push('Scholar · '+k.slice(6));else if(k.startsWith('week-'))a.push('Explorer · '+k.slice(5));
 if(e['first-question'])a.push('First Question');if(e['explore-five'])a.push('Ecosystem Explorer');
 if(e['weekly-streak'])a.push('Weekly Streak');if(e['light-scholar'])a.push('Light Scholar');
 if(e['learning-path'])a.push('Network Navigator');if(e['testnet-proof'])a.push('Testnet Builder');if(e['journey-complete'])a.push('Light Guide Pioneer');
 if(s.submissions.some(x=>x.status==='accepted'&&x.kind==='knowledge'))a.push('Knowledge Keeper');
 if(s.submissions.some(x=>x.status==='accepted'&&x.learning&&contributionTypes[x.kind]?.xp))a.push('Intelligence Contributor');
 if(s.submissions.some(x=>x.status==='accepted'&&x.learning&&['outdated','correction'].includes(x.kind)))a.push('Knowledge Guardian');
 if(courses.every(c=>e['course:'+c.id]))a.push('Ecosystem Scholar');
 if(e['course:inference'])a.push('AI Pioneer');
 if(s.submissions.some(x=>x.status==='accepted'&&x.kind==='bug'))a.push('Light Guardian');
 if(Object.keys(e).some(k=>k.startsWith('quest:')))a.push('Quest Explorer');
 return a;
}
function publicView(id,s,now){return {id,name:s.profile.name,bio:s.profile.bio,avatar:s.profile.avatar,xp:s.xp,level:1+Math.floor(s.xp/250),badges:awards(s),explorationCount:s.explored.length,contributionCount:s.submissions.filter(x=>x.status==='accepted').length,weekXP:s.period.week===week(now)?s.period.weekXP:0,monthXP:s.period.month===day(now).slice(0,7)?s.period.monthXP:0}}
function myView(id,s,now){return {...personal(s,now),...publicView(id,s,now),public:s.profile.public,explored:s.explored.filter(validProject),completed:Object.keys(s.earned).filter(k=>k.startsWith('quest:')).map(k=>k.slice(6)),today:s.questions.day===day(now)?s.questions.seen.length:0,streak:s.questions.last>=day(now-86400000)?s.questions.streak:0,best:s.questions.best,total:s.questions.total,submissions:s.submissions.filter(x=>validProject(x.project)).map(({id,kind,project,text,status,created,learning,source,title})=>({id,kind,project,text,status,created,learning,source,title})),recommended:recommend(s)}}
function recommend(s){const cats=new Set(projects.filter(p=>(s.explored.includes(p.id)||s.following?.includes(p.id)||s.favorites?.includes(p.id))).flatMap(p=>p.categoryIds));return projects.filter(p=>!s.explored.includes(p.id)).sort((a,b)=>b.categoryIds.filter(c=>cats.has(c)).length-a.categoryIds.filter(c=>cats.has(c)).length).slice(0,3).map(p=>p.id)}
async function getQuests(storage){return [...builtin,...(await read(storage,questsPath,[])).data].filter(q=>validProject(q.project))}
async function listed(storage){const page=await storage.list({prefix,limit:100});const paths=page.blobs.map(b=>b.pathname).filter(p=>/^guide-journey\/v1\/passports\/[a-f0-9]{64}\.json$/.test(p));const rows=[];for(let i=0;i<paths.length;i+=10){rows.push(...await Promise.all(paths.slice(i,i+10).map(async p=>({id:p.slice(prefix.length,-5),s:(await read(storage,p,null)).data}))))}return {rows:rows.filter(r=>r.s),more:!!page.hasMore}}
export async function verifyTestnet(address,txHash,call=async(method,params)=>{
 const r=await fetch('https://rpc.testnet.lightchain.ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(8000)});
 const j=await r.json();if(!r.ok||j.error)throw Error('Testnet verification unavailable.');return j.result;
}){
 if(typeof txHash!=='string'||!/^0x[a-fA-F0-9]{64}$/.test(txHash))fail(400,'Enter an existing Testnet transaction hash.');
 const [chain,receipt,finalized]=await Promise.all([call('eth_chainId',[]),call('eth_getTransactionReceipt',[txHash]),call('eth_getBlockByNumber',['finalized',false])]);
 if(BigInt(chain)!==8200n||!receipt||receipt.status!=='0x1'||receipt.transactionHash?.toLowerCase()!==txHash.toLowerCase()||receipt.from?.toLowerCase()!==address.toLowerCase()||!finalized?.number||BigInt(receipt.blockNumber)>BigInt(finalized.number))fail(400,'No finalized successful Testnet transaction from this wallet was verified.');
 return true;
}
const updatesPath='guide-journey/v1/updates.json'
const answerKey=[1,2,0,1,2,0]
function season(s,now){
 const w=week(now),m=day(now).slice(0,7)
 const amounts=Object.entries(s.earned).filter(([k])=>k.startsWith('quest:')||k.startsWith('course:')).map(([,v])=>v.date)
 return [
 {id:'week-'+w,title:'Weekly explorer',count:s.weekly?.start===w?s.weekly.ids.length:0,target:3,xp:50},
 {id:'month-'+m,title:'Monthly scholar',count:amounts.filter(d=>d.startsWith(m)).length,target:2,xp:100}
 ].map(x=>({...x,claimed:!!s.earned[x.id]}))
}
function personal(s,now){
 return {favorites:(s.favorites||[]).filter(validProject),following:(s.following||[]).filter(validProject),share:s.share===true,season:season(s,now),
 certificates:courses.filter(c=>s.earned['course:'+c.id]).map(c=>({id:c.id,date:s.earned['course:'+c.id].date})),
 guidance:s.guidance===true,needsPractice:courses.filter(c=>s.practice?.[c.id]&&!s.earned['course:'+c.id]).map(c=>c.id)}
}
async function activity(storage,admin,brief=false){
 const [{data:updates},quests,{rows,more},list]=await Promise.all([read(storage,updatesPath,[]),getQuests(storage),brief?{rows:[],more:false}:listed(storage),storage.list({prefix:'guide-questions/v1/',limit:100})])
 const feed=[...updates.filter(u=>validProject(u.project)),...quests.filter(q=>q.created).map(q=>({project:q.project,created:q.created,kind:'Quest',text:(q.sponsored?'Sponsored · ':'')+q.title}))]
 for(const {id,s} of rows)if(s.profile.public&&s.share)for(const c of personal(s,Date.now()).certificates)
 feed.push({passport:id,created:Date.parse(c.date),kind:'Academy',text:s.profile.name+' earned '+courses.find(t=>t.id===c.id).badge})
 const paths=new Set(list.blobs.map(b=>b.pathname))
 await Promise.all(projects.map(async p=>{
 const path='guide-questions/v1/'+p.id+'.json'
 if(!paths.has(path))return
 const {data}=await read(storage,path,[])
 for(const row of data)if(row.reply?.text)feed.push({
   project:p.id,kind:'Answer',id:row.id,text:row.text.slice(0,1500),
   answer:row.reply.text.slice(0,1600),long:row.reply.text.length>1600||row.text.length>1500,
   author:row.reply.role==='administrator'?'Administrator':'Developer',created:row.reply.created
 })
 }))
 const stats=admin?projects.map(p=>({project:p.id,followers:rows.filter(r=>r.s.following?.includes(p.id)).length,explored:rows.filter(r=>r.s.explored.includes(p.id)).length,answers:feed.filter(f=>f.project===p.id&&f.kind==='Answer').length})):undefined
 const participants=rows.filter(r=>r.s.profile.public&&r.s.share)
 return {feed:feed.sort((a,b)=>b.created-a.created).slice(0,150),stats,more,community:participants.reduce((n,r)=>n+r.s.xp,0)}
}

export async function journey(input,storage,address,admin=null,now=Date.now()){
 const action=input.action;
 if(action==='v5-public'){
 const id=input.id;if(!validId(id))fail(404,'Profile not found.');
 const {data:s}=await read(storage,prefix+id+'.json',null);if(!s?.profile.public)fail(404,'Profile is private or unavailable.');
 return {...publicView(id,s,now),certificates:s.share?personal(s,now).certificates:[]}}
 if(action==='v5-board'){
 const {rows,more}=await listed(storage);
 const field=input.period==='week'?'weekXP':input.period==='month'?'monthXP':input.period==='explorers'?'explorationCount':input.period==='contributors'?'contributionCount':'xp';
 return {entries:rows.filter(r=>r.s.profile.public).map(r=>publicView(r.id,r.s,now)).sort((a,b)=>b[field]-a[field]||a.id.localeCompare(b.id)).slice(0,25),more,scanned:rows.length}}
 if(action==='v7-metrics'||action==='v7-review-list'){
 if(action==='v7-review-list'&&!admin)fail(403,'Administrator required.');
 const {rows,more}=await listed(storage);
 const entries=rows.flatMap(({id,s})=>s.submissions.filter(x=>x.learning&&validProject(x.project)).map(x=>({...x,passport:id})));
 if(action==='v7-review-list')return {items:entries.filter(x=>['pending','publishing'].includes(x.status)),more};
 const reviewed=entries.filter(x=>x.status==='accepted');
 const pages=await Promise.all(['guide-knowledge/v1/','guide-questions/v1/'].map(prefix=>storage.list({prefix,limit:100})));
 const populated=new Set(pages.flatMap(page=>page.blobs.map(b=>b.pathname)));
 const load=async path=>populated.has(path)?read(storage,path,[]):{data:[]};
 const coverage=await Promise.all(projects.map(async p=>{
  const [{data:kb},{data:qa}]=await Promise.all([load('guide-knowledge/v1/'+p.id+'.json'),load('guide-questions/v1/'+p.id+'.json')]);
  return {project:p.id,knowledge:kb.filter(e=>e.revisions?.at(-1)?.active===true).length,answers:qa.filter(e=>e.reply?.text&&e.reply.learn!==false).length};
 }));
 return {coverage,more,approved:reviewed.filter(x=>contributionTypes[x.kind]?.xp).length,evaluated:entries.filter(x=>['helpful','gap','correction'].includes(x.kind)&&x.status!=='pending').length,lessons:reviewed.filter(x=>x.kind==='lesson').length};
 }
 if(!address)fail(403,'Verify your wallet to open your passport.');
 const id=passportId(address),path=prefix+id+'.json';
 if(action==='v5-activity'||action==='v5-stats'){
 if(action==='v5-stats'&&!admin)fail(403,'Administrator required.')
 return activity(storage,admin,input.brief===true&&!admin)
 }
 if(action==='v5-announce'){
 if(!admin)fail(403,'Administrator required.')
 const text=clean(input.text,600)
 if(!validProject(input.project)||!text||!['Update','Milestone','Coming soon'].includes(input.kind))fail(400,'Choose a project and enter an update.')
 await mutate(storage,updatesPath,()=>[],items=>{items.unshift({project:input.project,kind:input.kind,text,created:now});items.splice(150)})
 return {saved:true}
 }
 if(action==='v5-me'){const {data:s}=await read(storage,path,defaultState());return {...myView(id,s,now),quests:(await getQuests(storage)).map(({answer,...q})=>q)}}
 if(action==='v5-review-list'){
 if(!admin)fail(403,'Administrator approval required.');
 const {rows,more}=await listed(storage);
 return {items:rows.flatMap(({id,s})=>s.submissions.filter(x=>validProject(x.project)&&x.status==='pending'&&!x.learning).map(x=>({...x,passport:id}))),more}}
 if(action==='v5-quest-create'){
 if(!admin)fail(403,'Administrator approval required.');
 const title=clean(input.title,80),prompt=clean(input.prompt,300),opts=Array.isArray(input.options)?input.options.map(x=>clean(x,150)):[];
 if(!validProject(input.project)||!title||!prompt||opts.length!==3||opts.some(x=>!x)||new Set(opts).size!==3||!Number.isInteger(input.answer)||input.answer<0||input.answer>2)fail(400,'Enter a project, question, and three distinct options.');
 await mutate(storage,questsPath,()=>[],q=>{if(q.length>=100)fail(409,'Quest limit reached.');q.push({id:randomUUID(),created:now,sponsored:input.sponsored===true,project:input.project,title,prompt,options:opts,answer:input.answer,xp:50})});return {saved:true}}
 if(action==='v7-review'){
 if(!admin?.address||!validId(input.passport))fail(403,'Administrator required.');
 if(!['accepted','declined'].includes(input.status))fail(400,'Invalid review.');
 const target=prefix+input.passport+'.json';
 // Reserve the decision before the publication, so conflicting approvals cannot publish
 // a rejected record. A retry continues the same reserved decision.
 const state=await mutate(storage,target,defaultState,s=>{
  const item=s.submissions.find(x=>x.id===input.id&&x.learning);
  if(!item)fail(404,'Contribution not found.');
  if(item.status==='publishing'&&input.status==='accepted')return false;
  if(item.status!=='pending')fail(409,'Already reviewed.');
  if(input.status==='declined'||!contributionTypes[item.kind].xp){item.status=input.status;item.reviewed=now;return;}
  const title=clean(input.title,250),text=clean(input.text,16000);
  if(!title||!text||!validSource(input.source))fail(400,'Provide reviewed public text and an HTTPS source.');
  item.publication={title,text,source:input.source};item.status='publishing';
 });
 const item=state.submissions.find(x=>x.id===input.id);
 if(item.status==='publishing'){
  await publishContribution(storage,item.project,'review-'+item.id,item.publication.title,item.publication.text,item.publication.source,admin);
  await mutate(storage,target,defaultState,s=>{
   const x=s.submissions.find(x=>x.id===input.id);
   if(x.status!=='publishing')return false;
   x.status='accepted';x.reviewed=now;award(s,'contribution:'+x.id,contributionTypes[x.kind].xp,now);
  });
 }
 return {saved:true};
 }
 if(action==='v5-review'){
 if(!admin||!validId(input.passport))fail(403,'Administrator approval required.');
 if(!['accepted','declined'].includes(input.status))fail(400,'Invalid decision.');
 await mutate(storage,prefix+input.passport+'.json',defaultState,s=>{
 const item=s.submissions.find(x=>x.id===input.id&&!x.learning);if(!item)fail(404,'Contribution not found.');
 if(item.status!=='pending')fail(409,'Already reviewed.');
 item.status=input.status;item.reviewed=now;
 if(item.status==='accepted')award(s,'contribution:'+item.id,item.kind==='bug'?250:150,now);
 });return {saved:true}}
 const state=await mutate(storage,path,defaultState,async s=>{
 if(action==='v7-submit'){
 const kind=input.kind,title=clean(input.title,250),text=clean(input.text,1500);
 if(!Object.hasOwn(contributionTypes,kind)||!validProject(input.project)||!title||text.length<10)fail(400,'Choose a project, topic and explanation.');
 if(input.source&&!validSource(input.source))fail(400,'Use an HTTPS public source.');
 if(s.submissions.length>=40||s.submissions.filter(x=>['pending','publishing'].includes(x.status)).length>=5)fail(429,'Contribution queue limit reached.');
 if(s.submissions.some(x=>x.learning&&x.project===input.project&&x.title===title&&x.text===text))fail(409,'Already submitted.');
 s.submissions.push({id:randomUUID(),learning:true,kind,project:input.project,title,text,source:input.source||'',status:'pending',created:now});
 }else if(action==='v5-preference'){
 const key=input.key
 if(!['favorites','following','share','guidance'].includes(key)||typeof input.value!=='boolean')fail(400,'Invalid preference.')
 if(['favorites','following'].includes(key)){
 if(!validProject(input.project))fail(400,'Select a listed project.')
 const items=new Set(s[key]||[])
 if(input.value)items.add(input.project);else items.delete(input.project)
 s[key]=[...items]
 }else{
 if(key==='share'&&input.value&&!s.profile.public)fail(400,'Make your passport public first.')
 s[key]=input.value
 }
 }else if(action==='v5-claim'){
 const challenge=season(s,now).find(x=>x.id===input.id)
 if(!challenge||challenge.count<challenge.target||challenge.claimed)fail(409,'Challenge unavailable or already claimed.')
 award(s,challenge.id,challenge.xp,now)
 }else if(action==='v5-course'){
 const i=courses.findIndex(c=>c.id===input.id)
 if(i<0||![0,1,2].includes(input.choice))fail(400,'Invalid course or answer.')
 const key='course:'+input.id
 if(s.earned[key])return false
 if(s.attempts.day!==day(now))s.attempts={day:day(now),counts:{}}
 const n=s.attempts.counts[key]||0
 if(n>=3)fail(429,'Three attempts used. Try again next UTC day.')
 s.attempts.counts[key]=n+1
 if(answerKey[i]===input.choice)award(s,key,75,now);else {s.practice||={};s.practice[input.id]=true}
 }else if(action==='v5-testnet'){
 if(s.earned['testnet-proof'])return false;
 await verifyTestnet(address,input.hash);award(s,'testnet-proof',100,now);
 }else if(action==='v5-profile'){
 const name=clean(input.name,32),bio=clean(input.bio,180);
 if(!name||!avatars.includes(input.avatar)||typeof input.public!=='boolean')fail(400,'Enter a display name and select an avatar.');
 if(!input.public)s.share=false;
 s.profile={name,bio,avatar:input.avatar,public:input.public};
 }else if(action==='v5-explore'){
 if(!validProject(input.project))fail(404,'Unknown project.');
 if(s.weekly?.start!==week(now))s.weekly={start:week(now),ids:[]}
 if(!s.weekly.ids.includes(input.project))s.weekly.ids.push(input.project)
 if(s.explored.includes(input.project))return;
 s.explored.push(input.project);if(s.explored.length>=5)award(s,'explore-five',50,now);if(s.earned['learning-path']&&s.earned['explore-five'])award(s,'journey-complete',100,now);
 }else if(action==='v5-quiz'){
 const q=(await getQuests(storage)).find(q=>q.id===input.id);if(!q||!Number.isInteger(input.choice)||input.choice<0||input.choice>=q.options.length)fail(400,'Choose a valid option.');
 if(s.earned['quest:'+q.id])return false;
 if(s.attempts.day!==day(now))s.attempts={day:day(now),counts:{}};
 const n=s.attempts.counts[q.id]||0;if(n>=3)fail(429,'Quiz attempts reset tomorrow.');
 s.attempts.counts[q.id]=n+1;
 if(input.choice===q.answer){award(s,'quest:'+q.id,q.xp,now);
 if(builtin.every(q=>s.earned['quest:'+q.id]))award(s,'learning-path',500,now);
 if(s.earned['learning-path']&&s.earned['explore-five'])award(s,'journey-complete',100,now)}
 }else if(action==='v5-contribute'){
 const text=clean(input.text,1000);if(!validProject(input.project)||!['knowledge','bug'].includes(input.kind)||text.length<20)fail(400,'Select a project and provide at least 20 characters.');
 if(s.submissions.length>=40||s.submissions.filter(x=>x.status==='pending').length>=5)fail(429,'Contribution queue limit reached.');
 if(s.submissions.some(x=>x.project===input.project&&x.text===text))fail(409,'Already submitted.');
 s.submissions.push({id:randomUUID(),kind:input.kind,project:input.project,text,status:'pending',created:now});
 }else fail(400,'Unknown passport action.');
 });
 return {...myView(id,state,now),quests:(await getQuests(storage)).map(({answer,...q})=>q)};
}

export async function publicPassportFor(storage,address){
 const id=passportId(address),{data:s}=await read(storage,prefix+id+'.json',null);
 return s?.profile.public?id:null;
}
export async function projectPublic(project,storage){
 if(!validProject(project))fail(404,'Unknown project')
 const [{data:posts},quizzes,{data:kb}]=await Promise.all([read(storage,updatesPath,[]),getQuests(storage),read(storage,'guide-knowledge/v1/'+project+'.json',[])])
 return {updates:posts.filter(p=>p.project===project).map(p=>({title:p.kind,text:p.text})),quests:quizzes.filter(q=>q.project===project).map(q=>({title:q.title,text:q.xp+' XP'})),knowledge:kb.map(e=>e.revisions.at(-1)).filter(r=>r?.active===true).map(({title,text})=>({title,text}))}
}
