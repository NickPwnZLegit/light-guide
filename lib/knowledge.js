// Public, project-scoped knowledge. Only authenticated server writes may create entries.
import {randomUUID} from 'node:crypto';
import {projects} from '../src/data/projects.js';
const fail = (status,message) => {throw Object.assign(Error(message),{publicStatus:status});};
const pathFor = project => 'guide-knowledge/v1/'+project+'.json';
const readOptions = {access:'private',useCache:false};
const valid = (s,n) => typeof s==='string' && s.trim().length>0 && s.length<=n;
export async function knowledge(input,storage,admin) {
  if(!admin?.address) fail(403,'Verified admin session required.');
  if(!projects.some(p=>p.id===input.project)) fail(404,'Unknown Guide project.');
  const path=pathFor(input.project);
  const file=await storage.get(path,readOptions);
  const entries=file ? await new Response(file.stream).json() : [];
  if(input.action==='knowledge-list') return {entries};
  if(input.action!=='knowledge-save') fail(400,'Unknown knowledge action.');
  if(!valid(input.title,250)||!valid(input.text,16000)||typeof input.active!=='boolean')
    fail(400,'Provide a topic and public answer of up to 16,000 characters.');
  let entry=entries.find(r=>r.id===input.id);
  if(input.id && !entry) fail(404,'Knowledge entry not found.');
  if(entry && input.revision!==entry.revisions.length) fail(409,'Knowledge changed. Refresh before editing.');
  if(!entry) {
    if(entries.length>=100) fail(409,'Project knowledge limit reached.');
    entry={id:randomUUID(),revisions:[]};entries.unshift(entry);
  }
  if(entry.revisions.length>=100) fail(409,'Revision limit reached.');
  entry.revisions.push({title:input.title.trim(),text:input.text.trim(),active:input.active,created:Date.now(),author:admin.address});
  if(file && !file.blob.etag) fail(503,'Storage version unavailable.');
  await storage.put(path,JSON.stringify(entries),{access:'private',addRandomSuffix:false,...(file?{ifMatch:file.blob.etag}:{allowOverwrite:false})});
  return {entries};
}
const stop=new Set('what which when where how does about tell more this that with from have will would could should their there please project guide lightchain can may able become need want into here platform users user also and the for you your are was were has had'.split(' '));
const tokens=s=>(s.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]).map(w=>w.length>4&&w.endsWith('s')&&!w.endsWith('ss')?w.slice(0,-1):w);
const words=s=>tokens(s).filter(w=>w.length>=3&&!stop.has(w));
const phrase=(hay,needle)=>(' '+hay.join(' ')+' ').includes(' '+needle.join(' ')+' ');
export function rankEvidence(candidates,question,{global=false}={}) {
  const query=words(question),terms=[...new Set(query)];
  const pairs=query.slice(0,-1).map((w,i)=>[w,query[i+1]]);
  const ranked=candidates.flatMap(({id,project,name,role,text,created,title=''})=>{
    if(!valid(text,16000)||!Number.isFinite(created))return [];
    const body=tokens(text), context=tokens(title);
    const matches=terms.filter(t=>body.includes(t)||context.includes(t));
    if(!matches.length)return [];
    const score=matches.reduce((n,t)=>n+(context.includes(t)?4:0)+(body.includes(t)?2:0),0)
      +pairs.reduce((n,p)=>n+(phrase(context,p)?12:0)+(phrase(body,p)?8:0),0);
    const found=matches.find(t=>body.includes(t));
    const start=found?Math.max(0,text.toLowerCase().indexOf(found)-300):0;
    return [{id,project,name,role,date:new Date(created).toISOString(),score,
      excerpt:(start?'…':'')+text.slice(start,start+1200)+(text.length>start+1200?'…':'')}];
  }).sort((a,b)=>b.score-a.score||b.date.localeCompare(a.date));
  // A weak shared word must not override a strong multi-word topic match.
  // Keep similarly relevant projects separate rather than silently choosing one.
  return ranked.filter(r=>!global||r.score>=ranked[0].score*0.65).slice(0,3).map(({score,...r})=>r);
}
export async function projectKnowledge(project,storage) {
  const file=await storage.get(pathFor(project.id),readOptions);
  const entries=file?await new Response(file.stream).json():[];
  return entries.flatMap(entry=>{
    const r=entry.revisions?.at(-1);
    return r?.active===true?[{id:'admin-'+entry.id,project:project.id,name:project.name,role:'administrator',text:r.text,title:r.title,created:r.created}]:[];
  });
}
