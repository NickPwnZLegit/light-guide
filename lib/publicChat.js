import {directory,sponsored,lifetime,utcDay} from './chatDay.js'
import {randomUUID} from 'node:crypto'
import {comparisonAnswer,explain} from '../src/data/evidence.js'

export function publicText(text){
 return text.replace(/0x[a-f0-9]{40,}|\b[a-f0-9]{64}\b|\S+@\S+|\b(?:lcai_|sk-|Bearer\s+)\S+/gi,'[redacted]')
}
export function validPublic(text){
 return typeof text==='string' && text.trim() && text.length<=4000 && publicText(text)===text &&
   !/\b(seed phrase|private key|recovery phrase|password)\s*[:=]/i.test(text)
}
export async function publish(storage,question,answer,kind,job,day=utcDay(),links=[]){
 if(day!==utcDay())return false
 if(!['Directory','Sponsored'].includes(kind))return false
 const prefix=kind==='Directory'?directory:sponsored
 if(!validPublic(question)||typeof answer!=='string'||!answer.trim())return false
 const date=Date.now()
 const row={links,question,answer:publicText(answer),kind,date,jobId:job?.job_id||null}
 try{
  await storage.put(prefix+(9999999999999-date)+'-'+randomUUID()+'.json',JSON.stringify(row),
    {access:'private',addRandomSuffix:false,allowOverwrite:false})
  return true
 }catch{return false}
}
export async function history(storage,cursor,latest,service='sponsored',now=Date.now()){
 const paid=service==='sponsored'
 const prefix=paid?sponsored:directory
 const page=await storage.list({prefix,limit:latest?1:10,cursor:typeof cursor==='string'&&cursor.length<1024?cursor:undefined})
 const rows=await Promise.all(page.blobs.filter(x=>x.pathname.startsWith(prefix)).map(async x=>{
   const f=await storage.get(x.pathname,{access:'private',useCache:false})
   if(!f)return null
   const {question,answer,kind,date,jobId,links}=await new Response(f.stream).json()
   if(!Number.isSafeInteger(date)||kind!==(paid?'Sponsored':'Directory')||(paid&&date+lifetime<=now))return null
   return {question,answer,kind,date,jobId,links,...(paid?{expiresAt:date+lifetime}:{})}
 }))
 return {rows:rows.filter(Boolean).sort((a,b)=>b.date-a.date),cursor:page.hasMore?page.cursor:null}
}
export function directoryAnswer(text,data){
 const records=data.records||[]
 if(data.reference)return records.map((r,i)=>r.name+' · '+r.summary+' ['+(i+1)+']').join('\n\n')+(records.some(r=>r.sourceLabel?.startsWith('Whitepaper'))?'\n\nThe whitepaper describes a design. Current deployment requires separate evidence.':'')
        if((!records.length&&!data.replies?.length)||data.unsupported){return 'Unknown from these sources. The Guide cannot verify live claims or assess safety.';}
        const sources=data.replies||[];
        const notes=sources.map((r,i)=>r.name+' · '+(r.role==='website'?'Project website (unverified)':r.role==='administrator'?'Administrator':r.role==='creator'?'Creator':r.role==='metadata'?'Creator metadata':'Developer')+' statement ('+r.date.slice(0,10)+') ['+(records.length+i+1)+']: '+r.excerpt);

        if(data.forgeAnswer){
          return records.map((r,i)=>r.name+' ['+(i+1)+'] — '+r.summary).join('\n\n')+(notes.length?'\n\nCreator claims (independently unverified):\n'+notes.join('\n\n'):'');
        }
        return data.comparison?comparisonAnswer(records)+(notes.length?'\n\nContributor statements:\n'+notes.join('\n\n'):'')+(data.statusUnverified?'\n\nCurrent deployment and launch dates are unknown from these sources.':''):sources.length?(records[0]?.id==='lightvault'?explain(text,records)+'\n\n':'')+notes.join('\n\n')+'\n\nContributor statements are not independently verified.':explain(text,records);
}
