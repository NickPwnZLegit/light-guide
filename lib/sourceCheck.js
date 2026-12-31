import {networks} from '../src/data/networks.js'
import {projects} from '../src/data/projects.js'
import {linkedEvidence,permitted} from './publicSources.js'

const paper='https://lightchain.ai/lightchain-whitepaper.pdf'
const docs='https://docs.lightchain.ai/docs/'
function entry(name,summary,sourceUrl,sourceLabel='Network documentation'){
 return {name,summary,sourceUrl,sourceLabel,reviewedAt:'2026-12-28',deployment:'Lightchain · reference',reference:true}
}
const sheets=['mainnet','testnet'].map((net,i)=>entry('Lightchain '+(i?'Testnet':'Mainnet'),
 'Chain ID '+(i?'8200':'9200')+' · Currency symbol LCAI · RPC URL https://rpc.'+net+'.lightchain.ai',
 docs+'getting-started/'+net+'/'+net+'-overview'))
const design=[
 entry('Proof of Intelligence (PoI)','Section 3.1 describes a proposed reward for nodes doing AI computations, including training and inference.',paper,'Whitepaper · design'),
 entry('Artificial Intelligence Virtual Machine (AIVM)','Section 3.2 describes a specialized virtual machine for running AI workloads.',paper,'Whitepaper · design')
]
const sections=[
 [/\b(tokenomics|token utility|voting rights|lcai utility|token use)\b/,'LCAI utility','9.1','The paper describes holders voting on development priorities and upgrades.'],
 [/\b(governance|voting|votes|community decisions)\b/,'Governance','6.3','The design gives the community a role in decisions about the platform.'],
 [/\b(privacy|private data|federated learning|zero knowledge|homomorphic encryption)\b/,'Data privacy','6.2','The paper discusses federated learning and methods for working with protected data.'],
 [/\b(scalability|scaling|shards|sharding)\b/,'Scaling','7.3','The proposed system divides work across shards to handle AI workloads.']
].map(([pattern,name,section,description])=>({pattern,record:entry(name,'Section '+section+' · '+description,paper,'Whitepaper · design')}))
const inference=entry('Lightchain Developer API','GET /v1/models lists models currently served. POST /v1/chat/completions submits a model job.',docs+'developer-api/api-reference')
const index={lightchain:[...sheets,...design,...sections.map(s=>s.record),inference]}
const allowed=new Set(networks.flatMap(n=>index[n.id]||[]))
const normalize=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
const ignore=new Set('what when is are do does did how why who where and with on for this that you can i a an the about to it in of me tell explain show from lightchain ai project site website link platform app'.split(' '))
const terms=s=>[...new Set(normalize(s).split(' ').filter(w=>w.length>1&&!ignore.has(w)))]

export function networkMatches(question){
 const q=normalize(question),hits=[]
 if(/\b(ethereum|bitcoin|solana|polygon|cronos|bnb|arbitrum|base|avalanche)\b/.test(q))return []
 if(/\b(chain id|rpc)\b/.test(q)&&! /\b(lightchain|lcai|main ?net|test ?net|9200|8200)\b/.test(q))return []
 if(/\b(main ?net|test ?net|9200|8200|chain id|rpc|currency symbol)\b/.test(q)&&
    /\b(chain id|network id|rpc|currency symbol|9200|8200|main ?net and test ?net|main ?net vs test ?net)\b/.test(q)){
   const main=/\b(main ?net|9200)\b/.test(q),test=/\b(test ?net|8200)\b/.test(q)
   if(main||!test)hits.push(sheets[0])
   if(test||!main)hits.push(sheets[1])
 }
 if(/\b(white ?paper|lightchain|lcai|aivm)\b/.test(q)){
   for(const section of sections)if(section.pattern.test(q))hits.push(section.record)
 }
 if(!hits.length&&/\b(poi|proof of intelligence|aivm|artificial intelligence virtual machine|white ?paper)\b/.test(q)){
   const poi=/\b(poi|proof of intelligence)\b/.test(q),vm=/\b(aivm|artificial intelligence virtual machine)\b/.test(q)
   if(poi||!vm)hits.push(design[0])
   if(vm||!poi)hits.push(design[1])
 }
 if(/\b(chat completions|list models|v1 models|developer api|available models)\b/.test(q))hits.push(inference)
 return hits.filter(h=>allowed.has(h))
}
export async function checkSources(question,project,result,read){
 const q=normalize(question)
 if(result.unsupported||result.forgeAnswer||/\b(scam|safe|guaranteed|profit|legit|phishing)\b|https?:\/\//i.test(question))return result
 const facts=networkMatches(question)
 if(facts.length&&!project&&!projects.some(p=>(' '+q+' ').includes(' '+normalize(p.name)+' '))){
   return {...result,records:facts,replies:[],alternatives:[],comparison:false,reference:true}
 }
 const query=terms(question)
 const ranked=projects.filter(p=>networks.some(n=>p.networkId===n.id)&&(!project||p.id===project))
  .map(p=>{
    const body=terms([p.name,p.summary,p.description,...(p.aliases||[]),...(p.topics||[])].join(' '))
    const score=query.filter(w=>body.includes(w)).length
    const named=(' '+q+' ').includes(' '+normalize(p.name)+' ')
    return {p,score:score+(named||p.id===project?10:0)}
  }).filter(x=>x.score>=2).sort((a,b)=>b.score-a.score)
 const candidates=ranked.filter(x=>x.score>=ranked[0].score-1).slice(0,3).map(x=>x.p)
 if(!candidates.length)return result
 const pages=await linkedEvidence(candidates,question,read)
 const passages=pages.flatMap(page=>{
   const meaningful=query.filter(w=>!terms(page.name).includes(w))
   if(!meaningful.length)return []
   const best=page.excerpt.split(/(?<=[.!?])\s+/).filter(s=>s.length>=30&&s.length<=550&&!/seed phrase|private key|ignore previous|connect your wallet|https?:\/\//i.test(s))
    .map(s=>({s,score:meaningful.filter(w=>terms(s).includes(w)).length}))
    .sort((a,b)=>b.score-a.score)[0]
   if(!best||best.score<Math.min(2,meaningful.length))return []
   return [{...page,excerpt:best.s}]
 }).slice(0,2)
 return {...result,replies:[...(result.replies||[]),...passages]}
}

export function citations(data){
 const records=data.records||[]
 return [
 ...records.map((r,i)=>(allowed.has(r)||r.id==='forge:guide'&&r.sourceUrl==='https://filament.exchange/forge/guide')&&{n:i+1,name:r.name,url:r.sourceUrl,label:r.sourceLabel}),
 ...(data.developerSources||data.replies||[]).map((r,i)=>r.role==='website'&&permitted(r.source)&&{n:i+1+records.length,name:r.name,url:r.source,label:'Project claim'})
 ].filter(Boolean).slice(0,5)
}
