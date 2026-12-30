import {resolveForgeKnowledge,tokenCue} from './forgeKnowledge.js';
import {reference} from '../src/data/context.js'
import {publicPassportFor} from './journey.js';
import {configuredOrigin} from './guide.js';
import {rankEvidence,projectKnowledge} from './knowledge.js';
import {progress} from './badges.js';
import {pool} from '../src/data/rewards.js';
import { createHash,randomBytes } from 'node:crypto';
import { getAddress,verifyMessage,parseEther,ZeroAddress } from 'ethers';
import { projects } from '../src/data/projects.js';
import { retrieve,discoveryIntent,discoveryProjects,alternativePlatforms,comparisonIntent } from '../src/data/evidence.js';
import { fee,replyMessage,validQuestion } from '../src/data/questions.js';

function reject(status,message) {
  throw Object.assign(Error(message),{publicStatus:status});
}
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const rpcURL='https://rpc.mainnet.lightchain.ai';
async function rpc(method,params=[]) {
  const res=await fetch(rpcURL,{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(8000)});
  const data=await res.json();
  if (!res.ok || data.error) throw Error('RPC unavailable');
  return data.result;
}
function settings(project,env) {
  if (!projects.some(p=>p.id===project)) reject(404,'Unknown Guide project.');
  const assignments=JSON.parse(env.GUIDE_PROJECT_DEVS || '{}');
  const assigned=assignments[project] ?? env.GUIDE_DEFAULT_DEV;
  const owner=assigned?getAddress(assigned):null;
  const treasury=owner && env.GUIDE_QUESTIONS_ENABLED==='true' && env.GUIDE_QUESTION_TREASURY ?
    getAddress(env.GUIDE_QUESTION_TREASURY) : null;
  if (treasury===ZeroAddress || owner===ZeroAddress) throw Error('Invalid configuration');
  return {owner,treasury};
}

export async function publicDiscussions(storage,cursor,waiting=false){
  const prefix='guide-questions/v1/'
  const paths=new Set((await storage.list({prefix,limit:1000})).blobs.map(b=>b.pathname))
  const groups=await Promise.all(projects.map(async p=>{
    const path=prefix+p.id+'.json'
    if(!paths.has(path))return []
    const file=await storage.get(path,{access:'private',useCache:false})
    if(!file)throw Error('Discussion unavailable')
    const items=await new Response(file.stream).json()
    return items.map(({id,text,created,reply})=>({
      id,project:p.id,kind:p.name,question:text,date:reply?.created||created,
      answer:reply?.text||null,role:reply?.role
    }))
  }))
  const all=groups.flat().filter(row=>!waiting||!row.answer).sort((a,b)=>b.date-a.date||a.id.localeCompare(b.id))
  const start=cursor?all.findIndex(r=>r.id===cursor)+1:0
  const rows=all.slice(start,start+10)
  return {rows,cursor:start+rows.length<all.length?rows.at(-1).id:null}
}

export async function questions(input,storage,env=process.env,call=rpc,admin=null,verifiedWallet=null) {
  if (input.action==='inbox') {
    const address=getAddress(input.wallet);
    const owned=projects.filter(p=>settings(p.id,env).owner===address);
    if (!owned.length) return {assigned:false,items:[]};
    // List first so empty projects cost no individual reads.
    const paths=new Set();
    let cursor;
    do {
      const page=await storage.list({prefix:'guide-questions/v1/',cursor});
      page.blobs.forEach(b=>paths.add(b.pathname));
      cursor=page.hasMore?page.cursor:undefined;
    } while (cursor);
    const groups=await Promise.all(owned.map(async p=>{
      const path='guide-questions/v1/'+p.id+'.json';
      const file=paths.has(path) && await storage.get(path,{access:'private',useCache:false});
      const rows=file ? await new Response(file.stream).json() : [];
      // Only confirmed question payments count. Replies never create a fee.
      const paid=new Set();
      let first=null;
      for (const row of rows) {
        if (!/^0x[0-9a-f]{64}$/i.test(row.payment)) continue;
        paid.add(row.payment.toLowerCase());
        first=first===null?row.created:Math.min(first,row.created);
      }
      const items=rows.filter(row=>!row.reply).map(({text,id,created})=>({project:p.id,name:p.name,text,id,created}));
      return {items,reward:{project:p.id,name:p.name,...pool(paid.size,first)}};
    }));
    return {assigned:true,items:groups.flatMap(g=>g.items).sort((a,b)=>b.created-a.created),
      rewards:groups.map(g=>g.reward).sort((a,b)=>b.count-a.count)};
  }
  const {project,action,text,id,signature,issued,txHash,salt}=input;
  const {owner,treasury}=settings(project,env);
  const path='guide-questions/v1/'+project+'.json';
  const file=await storage.get(path,{access:'private',useCache:false});
  const rows=file ? await new Response(file.stream).json() : [];
  const communityPosting=!treasury&&projects.some(p=>p.id===project&&p.listingType==='lightchain-hub')
  const view=()=>({owner,communityPosting,enabled:Boolean(treasury),threads:rows.map(({payment,authorKey,...row})=>row)});
  if (action==='list') return view();
  if(action==='community-post'){
    if(!verifiedWallet||!communityPosting)reject(403,'Free posting is limited to listed dApps.')
    if(!validQuestion(text))reject(400,'Enter a question of 1 to 250 words.')
    if(!/^[a-f0-9-]{36}$/i.test(input.requestId||''))reject(400,'Missing posting reference.')
    const authorKey=digest(['community-author',project,verifiedWallet.toLowerCase()])
    const ref=digest(['community-question',authorKey,input.requestId])
    if(rows.some(r=>r.id===ref))return view()
    if(rows.filter(r=>r.authorKey===authorKey&&Date.now()-r.created<86400000).length>=5)
      reject(429,'Five questions per project in 24 hours. Try again later.')
    let badges=[]
    if(input.shareBadges===true){
      try{badges=(await progress(storage,verifiedWallet,text,project)).badges.slice(-3)}catch{}
    }
    rows.unshift({id:ref,authorKey,text:text.trim(),created:Date.now(),badges})
  }else if (action==='admin-post') {
    if (!admin?.address) reject(403,'Verified admin session required.');
    if (!validQuestion(text)) reject(400,'Enter a question of 1 to 250 words.');
    if (!/^[a-f0-9-]{36}$/i.test(input.requestId||'')) reject(400,'Missing posting reference.');
    const ref=digest(['admin-question',project,admin.address,input.requestId]);
    if (rows.some(r=>r.id===ref)) return view();
    let badges=[];
    if(input.shareBadges===true){
      try {badges=(await progress(storage,admin.address,text,project)).badges.slice(-3)} catch {}
    }
    const passport=input.sharePassport===true?await publicPassportFor(storage,admin.address).catch(()=>null):null;
    rows.unshift({id:ref,text:text.trim(),created:Date.now(),adminPost:true,badges,...(passport?{passport}:{})});
  } else if (action==='reply' || action==='admin-reply') {
    const row=rows.find(r=>r.id===id);
    if (!row) reject(404,'Question not found.');
    if (row.reply) reject(409,'This question already has a reply.');
    if (typeof text!=='string' || !text.trim() || text.length>16000) reject(400,'Enter a reply up to 16,000 characters.');
    // Explicit opt-in is bound to the wallet signature. Old signed clients and
    // existing records retain their historical learning behavior.
    if (input.learn!==undefined && typeof input.learn!=='boolean') reject(400,'Invalid Intelligence preference.');
    if (action==='admin-reply') {
      if (!admin?.address) reject(403,'Verified admin session required.');
      if (typeof input.learn!=='boolean') reject(400,'Choose whether Intelligence may use this answer.');
    } else {
      const origin=configuredOrigin(env);
      if (!origin || !Number.isSafeInteger(issued) || Math.abs(Date.now()-issued)>300000)
        reject(403,'Refresh the page and sign again.');
      let signer;
      try { signer=verifyMessage(replyMessage(origin,project,id,text,issued,input.learn),signature); } catch {}
      if (!owner || signer!==owner) reject(403,'Only the assigned developer can reply.');
    }
    row.reply={text:text.trim(),created:Date.now(),role:action==='admin-reply'?'administrator':'developer',learn:input.learn!==false};
  } else if (action==='prepare' || action==='submit') {
    if (!validQuestion(text)) reject(400,'Enter a question of 1 to 250 words.');
    if (!treasury) reject(403,'New questions are paused. No payment requested.');
    const wallet=getAddress(input.wallet);
    const nonce=action==='prepare'?randomBytes(16).toString('hex'):salt;
    if (!/^[a-f0-9]{32}$/.test(nonce)) reject(400,'Invalid question reference.');
    const data='0x'+digest(['guide-question-v1',project,wallet,text.trim(),nonce]);
    if (action==='prepare') {
      if (BigInt(await call('eth_chainId'))!==9200n || await call('eth_getCode',[treasury,'latest'])!=='0x')
        reject(503,'Payment destination unavailable.');
      return {salt:nonce,transaction:{from:wallet,to:treasury,value:'0x'+parseEther(fee).toString(16),data}};
    }
    if (!/^0x[0-9a-f]{64}$/i.test(txHash)) reject(400,'Invalid transaction reference.');
    const hash=txHash.toLowerCase();
    if (rows.some(r=>r.payment===hash)) return view();
    const [chain,tx,receipt,tip]=await Promise.all([call('eth_chainId'),call('eth_getTransactionByHash',[hash]),
      call('eth_getTransactionReceipt',[hash]),call('eth_blockNumber')]);
    if (!receipt || !tx || BigInt(tip)<BigInt(receipt.blockNumber)+2n)
      reject(409,'Awaiting confirmation. Check again without paying twice.');
    if (BigInt(chain)!==9200n || BigInt(tx.chainId)!==9200n || receipt.status!=='0x1' ||
        receipt.transactionHash!==hash || tx.hash!==hash || tx.blockHash!==receipt.blockHash ||
        getAddress(tx.from)!==wallet || getAddress(tx.to)!==treasury || tx.input!==data ||
        BigInt(tx.value)!==parseEther(fee)) reject(400,'Payment does not match this question.');
    let badges=[];
    if(input.shareBadges===true){
      try {badges=(await progress(storage,wallet,text,project)).badges.slice(-3)} catch {}
    }
    rows.unshift({id:digest(hash),payment:hash,text:text.trim(),badges,created:Date.now()});
  } else reject(400,'Unknown action.');
  if (file && !file.blob.etag) throw Error('Missing storage version');
  await storage.put(path,JSON.stringify(rows),{access:'private',addRandomSuffix:false,
    ...(file?{ifMatch:file.blob.etag}:{allowOverwrite:false})});
  return view();
}


// Only server-verified public answers are evidence. Question text is used for matching,
// never returned to the model as evidence. Legacy signed replies keep developer attribution.
async function projectEvidence(project,storage,paths=null) {
  const discussion='guide-questions/v1/'+project.id+'.json';
  const knowledge='guide-knowledge/v1/'+project.id+'.json';
  const [dev,admin]=await Promise.all([
    (async()=>{
      if(paths&&!paths.has(discussion))return [];
      const file=await storage.get(discussion,{access:'private',useCache:false});
      const rows=file?await new Response(file.stream).json():[];
      return rows.filter(r=>r.reply?.text && r.reply.learn!==false).map(r=>({id:r.id,project:project.id,name:project.name||project.id,
        role:r.reply.role==='administrator'?'administrator':'developer',title:r.text,text:r.reply.text,created:r.reply.created}));
    })(),
    paths&&!paths.has(knowledge)?[]:projectKnowledge(project,storage)
  ]);
  return [...dev,...admin];
}
export async function developerEvidence(records,question,storage) {
  const results=await Promise.all(records.filter(r=>r.id).map(p=>projectEvidence(p,storage).catch(()=>[])));
  return rankEvidence(results.flat(),question);
}
async function populatedPaths(storage) {
  const lists=await Promise.all(['guide-questions/v1/','guide-knowledge/v1/'].map(async prefix=>{
    let cursor;const paths=[];
    do {
      const page=await storage.list({prefix,cursor});
      paths.push(...page.blobs.map(b=>b.pathname));
      cursor=page.hasMore?page.cursor:undefined;
    }while(cursor);
    return paths;
  }));
  return new Set(lists.flat());
}
const normalize=s=>' '+s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()+' ';
function namedProjects(question) {
  const q=normalize(question);
  const full=projects.filter(p=>q.includes(normalize(p.name)));
  const aliases=projects.filter(p=>(p.aliases||[]).some(a=>q.includes(normalize(a))));
  // A generic alias embedded in another project's full name is not a second project.
  return [...new Set([...full,...aliases.filter(p=>!full.some(f=>f!==p&&(p.aliases||[]).some(a=>normalize(f.name).includes(normalize(a)))) )])];
}
// Both answer modes receive exactly the same project selection and citations.
// Read all populated, approved project knowledge for a global question, not
// just projects that happened to match the static directory description.
export async function resolveEvidence(question,projectId,storage,forgeOptions={}) {
  const base=retrieve(question,projectId);
  const guideContext=!projectId&&reference(question);if(guideContext)return {records:[guideContext],unsupported:false,replies:[]};
  const named=!projectId?namedProjects(question):[];
  // Explicit app context wins over token names. Global token queries may use
  // Forge only when independently scoped by token language or a strong name match.
  const forgeScoped=typeof projectId==='string'&&(projectId.startsWith('forge:')||projectId==='filament');
  const tokenContext=tokenCue(question)&&(!named.length||named.some(p=>p.id==='filament')||/\b(token|coin|memecoin)\b/i.test(question)&&!named.some(p=>['lightvault','lightchain-bridge','lcai-faucet'].includes(p.id)));
  const allowNameLookup=!projectId&&!named.length&&!base.records.length&&/^(?:what is|tell me about|who created)\s+.{2,65}[?.]?$/i.test(question.trim());
  if(forgeOptions.enableForge===true&&(forgeScoped||!projectId&&(tokenContext||allowNameLookup||!named.length&&/\b[A-Z][A-Z0-9]{1,13}\b/.test(question)))){
    const found=await resolveForgeKnowledge(question,projectId,storage,{...forgeOptions,allowNameLookup});
    if(found)return found;
  }
  if(typeof projectId==='string'&&projectId.startsWith('forge:'))return {records:[],unsupported:true,replies:[]};

  const comparison=comparisonIntent(question);
  const catalogStatus=/\b(which|what|list)\b.*\b(?:live|currently|current|launched)\b/i.test(question)&&! /\b(price|safety|safe|scam|balance|profit|apy|apr|buy|sell|guarantee)\b/i.test(question);
  if(catalogStatus&&!projectId&&!namedProjects(question).length)return {records:projects.filter(p=>p.listingType==='lightchain-hub').slice(0,8),unsupported:false,replies:[],comparison:true,statusUnverified:true};

  if(base.unsupported)return {...base,replies:[]};
  const scoped=projectId?projects.filter(p=>p.id===projectId):namedProjects(question);
  if(projectId&&!scoped.length)return {records:[],unsupported:false,replies:[]};
  if(scoped.length){
    const replies=rankEvidence((await Promise.all(scoped.map(p=>projectEvidence(p,storage)))).flat(),question);
    return {records:scoped,unsupported:false,replies,comparison:comparison&&scoped.length>1};
  }
  // Network comparison is a dedicated static reference, not a project question.
  if(base.records[0]?.name==='Lightchain networks'&&base.records[1]?.id==='lcai-faucet')return {...base,replies:[]};
  const intent=discoveryIntent(question);
  const discovery=intent?discoveryProjects(question,intent):[];
  const eligible=discovery.length?discovery:projects;
  const paths=await populatedPaths(storage);
  const candidates=await Promise.all(eligible.filter(p=>paths.has('guide-questions/v1/'+p.id+'.json')||paths.has('guide-knowledge/v1/'+p.id+'.json')).map(p=>projectEvidence(p,storage,paths)));
  const replies=rankEvidence(candidates.flat(),question,{global:true});
  const records=replies.length?[...new Set(replies.map(r=>r.project))].map(id=>projects.find(p=>p.id===id)):discovery.length?[discovery[0]]:base.records;
  const compared=comparison?[...new Set([...records,...discovery,...base.records])].slice(0,5):records;
  return {records:compared,unsupported:false,replies,comparison,alternatives:alternativePlatforms(question,compared,intent)};
}
export async function publicSearch(text,storage){
 const q=typeof text==='string'?text.trim().toLowerCase():''
 if(q.length<3||q.length>80)return {items:[]}
 const paths=await populatedPaths(storage)
 const entries=await Promise.all(projects.map(async p=>{
  const path='guide-questions/v1/'+p.id+'.json'
  const file=paths.has(path)&&await storage.get(path,{access:'private',useCache:false})
  const rows=file?await new Response(file.stream).json():[]
  const knowledge=paths.has('guide-knowledge/v1/'+p.id+'.json')?await projectKnowledge(p,storage):[]
  return [...rows.filter(r=>r.reply?.text).map(r=>({section:'qa',label:r.text+' · '+r.reply.text})),...knowledge.map(r=>({section:'knowledge',label:r.title+' · '+r.text}))].filter(r=>r.label.toLowerCase().includes(q)).map(r=>({...r,project:p.id,name:p.name,label:r.label.slice(0,180)}))
 }))
 return {items:entries.flat().slice(0,20)}
}
