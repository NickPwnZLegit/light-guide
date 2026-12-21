import {createHmac} from 'node:crypto';
import {getAddress} from 'ethers';
import {categories} from '../src/data/categories.js';
import {retrieve} from '../src/data/evidence.js';

const dayMs=86400000;
const digest=value=>createHmac('sha256',process.env.BLOB_READ_WRITE_TOKEN).update('achievements-v1:'+value).digest('hex');
const path=wallet=>'guide-progress/v1/'+digest(getAddress(wallet))+'.json';
export function summary(state={},now=Date.now()){
  const day=Math.floor(now/dayMs);
  const today=day===state.day?state.seen.length:0;
  const streak=state.last>=day-1?state.run:0;
  const total=state.total||0;
  const tracks=categories.filter(c=>state.counts?.[c.id]).map(c=>({name:c.name,count:state.counts[c.id]})).sort((a,b)=>b.count-a.count);
  const badges=[];
  if(total)badges.push('First question');
  if(state.best)badges.push('Daily Five');
  if(state.best>=7)badges.push('Weekly Streak');
  if(state.networks)badges.push('Network Navigator');
  if(tracks.length>=5)badges.push('Ecosystem Explorer');
  if(total>=50)badges.push('Guide Scholar');
  for(const {name,count} of tracks) {
    const level=[25,10,5].find(n=>count>=n);
    if(level)badges.push(name+' · '+level);
  }
  return {day,today,streak,best:state.best||0,total,tracks,badges};
}
export function advance(state,text,project,now=Date.now()){
  const normalized=text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  if (!normalized) return false;
  const {records,unsupported}=retrieve(text,project);
  if(!records.length || unsupported)return false;
  const day=Math.floor(now/dayMs);
  if(state.day>day)return false;
  if(state.day!==day){state.seen=[];state.day=day}
  const id=digest(day+'|'+(project||'')+'|'+normalized);
  if(state.seen.includes(id)||state.seen.length>=100)return false;
  state.seen.push(id);
  state.total=(state.total||0)+1;
  if(state.seen.length===5){
    state.run=state.last===day-1?state.run+1:1;
    state.last=day;
    state.best=Math.max(state.best||0,state.run);
  }
  const best=records[0];
  if(best.name==='Lightchain networks' && records[1]?.id==='lcai-faucet')state.networks=true;
  const tracks=best.categoryIds || (best.name==='DEX Scanner'?['dex']:['education']);
  state.counts??={};
  for(const key of tracks)state.counts[key]=(state.counts[key]||0)+1;
  return true;
}
export async function progress(storage,wallet,text,project){
  const key=path(wallet);
  for(let i=0;i<4;i++){
    const file=await storage.get(key,{access:'private',useCache:false});
    const state=file?await new Response(file.stream).json():{};
    if(!text||!advance(state,text,project))return summary(state);
    if(file&&!file.blob.etag)throw Error('Version missing');
    try{
      await storage.put(key,JSON.stringify(state),{access:'private',addRandomSuffix:false,
        ...(file?{ifMatch:file.blob.etag}:{allowOverwrite:false})});
      return summary(state);
    }catch(e){if(i===3)throw e}
  }
}
