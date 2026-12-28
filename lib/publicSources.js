// Public reference lookup: read bounded public content from the selected catalog records.
// URLs never come from a question, retrieved document or model. Do not follow redirects.
import https from 'node:https';
import {resolve4} from 'node:dns/promises';
import {projects} from '../src/data/projects.js';
import {rankEvidence} from './knowledge.js';
const limit=160_000;
// New directory entries do not automatically receive outbound access.
const hosts=new Set(['filament.exchange','www.gaimarcade.com','www.lightapps.ai','lighttable.fyi','frankenlyricsai.com','orcanode.win','orcalearn.ai','bridge.lightchain.ai','lightfaucet.ai','mainnet.lightscan.app','workers.lightchain.ai','deploy.lightchain.ai','light-of-hope.net','pwnz.live','edennetwork.live'])
export function permitted(url){
 try{
  const u=new URL(url)
  const blocked=(process.env.GUIDE_BLOCKED_HOSTS||'').toLowerCase().split(',').map(s=>s.trim()).filter(Boolean)
  return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&hosts.has(u.hostname)&&
    !blocked.some(h=>u.hostname===h||u.hostname.endsWith('.'+h))
 }catch{return false}
}
const cache=new Map()
async function cached(url){
 const old=cache.get(url)
 if(old?.expires>Date.now())return old.promise
 const promise=download(url).catch(()=>'')
 cache.set(url,{promise,expires:Date.now()+300000})
 return promise
}
export function publicIPv4(ip){
 const a=ip.split('.').map(Number);
 return a.length===4&&a.every(n=>Number.isInteger(n)&&n>=0&&n<=255)&&
 !([0,10,127,169,172,192,198,100,203,224,240,255].includes(a[0])&&(
 [0,10,127,169,192,198,203,224,240,255].includes(a[0])||a[0]===172&&a[1]>=16&&a[1]<=31||a[0]===100&&a[1]>=64&&a[1]<=127))&&a[0]<224;
}
export function sourceLinks(records){
 return records.slice(0,3).flatMap(r=>{
  const p=projects.find(x=>x.id===r.id);
  if(!p)return [];
  return [...new Set([p.website,p.documentation].filter(permitted))].map(url=>({project:p.id,name:p.name,url}));
 }).slice(0,4);
}
async function download(url){
 const u=new URL(url);
 if(u.protocol!=='https:'||u.username||u.password||u.port)return '';
 const ips=await Promise.race([resolve4(u.hostname),new Promise((_,reject)=>{const t=setTimeout(()=>reject(Error('DNS timeout')),1200);t.unref()})]);
 if(!ips.length||!ips.every(publicIPv4))return '';
 return new Promise((resolve,reject)=>{
  let size=0;const chunks=[];
  const req=https.get(u,{family:4,autoSelectFamily:false,lookup:(_host,_opts,cb)=>cb(null,ips[0],4),headers:{'User-Agent':'Light Guide public reference reader','Accept':'text/html,text/plain'}},res=>{
   if(res.statusCode!==200||!/^text\/(html|plain)(;|$)/i.test(res.headers['content-type']||'')){res.resume();resolve('');return;}
   res.on('data',chunk=>{size+=chunk.length;if(size>limit){req.destroy();resolve('');}else chunks.push(chunk)});
   res.on('end',()=>resolve(Buffer.concat(chunks).toString('utf8')));
   res.on('error',reject);
  });
  const timeout=setTimeout(()=>req.destroy(Error('Source timeout')),2500);
  req.on('close',()=>clearTimeout(timeout));req.on('error',reject);
 });
}
export function publicText(html){
 return html.replace(/<!--[\s\S]*?-->/g,' ').replace(/<(script|style|noscript|svg|template|head)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ')
 .replace(/<[^>]*>/g,' ').replace(/&(?:nbsp|amp|lt|gt|quot|#\d+|#x[0-9a-f]+);/gi,' ').replace(/\s+/g,' ').trim();
}
export async function linkedEvidence(records,question,read=cached){
 const links=sourceLinks(records);
 const results=await Promise.all(links.map(async l=>{
  try{
   const body=publicText(await read(l.url));
   if(body.length<60)return [];
   const chunks=[];for(let i=0;i<body.length&&chunks.length<20;i+=950)chunks.push({id:'web-'+l.project+'-'+l.url+'-'+i,project:l.project,name:l.name,role:'website',title:l.name,text:body.slice(i,i+1100),created:Date.now(),source:l.url});
   return chunks;
  }catch{return []}
 }));
 return rankEvidence(results.flat(),question);
}
