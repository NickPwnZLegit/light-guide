// Fixed vocabulary only. A model citation can change ordering, never create facts or new sources.
const topics={
 wallet:/\b(wallet|wallets|balances?|assets?)\b/i,
 creator:/\b(content|social|publish|post)\b/i,
 gaming:/\b(game|games|gaming|tournament|emulator)\b/i,
 forge:/\b(forge|filament|graduated|curve)\b/i,
 tokens:/\b(tokens?|coins?|utility|memecoin)\b/i,
 tools:/\b(developer|build|deploy|contract|api)\b/i,
 networks:/\b(mainnet|testnet|bridge|network)\b/i,
 trading:/\b(dex|swap|liquidity|pool)\b/i,
 ai:/\b(ai|inference|model|intelligence)\b/i
}
const key='guide-ai/learning/source-counts.json'
const tag=q=>Object.keys(topics).filter(t=>topics[t].test(q)).slice(0,3).join('+')||'other'
const read=async storage=>{
 const file=await storage.get(key,{access:'private',useCache:false})
 return {file,counts:file?await new Response(file.stream).json():{}}
}
export async function learn(storage,question,answer,records,replies=[]){
 const topic=tag(question)
 const refs=[...records.map(r=>r.id),...replies.map(r=>r.project)]
 const ids=new Set()
 for(const m of answer.matchAll(/\[(\d+)\]/g)){
   const id=refs[Number(m[1])-1]
   if(typeof id==='string'&&/^[a-z0-9][a-z0-9:-]{0,85}$/i.test(id))ids.add(id)
 }
 if(!ids.size)ids.add('unknown')
 for(let i=0;i<6;i++){
   const {file,counts}=await read(storage)
   if(file&&!file.blob.etag)throw Error('Missing version')
   const scores=counts[topic]??={}
   for(const id of ids)scores['ref:'+id]=Math.min(1000,(scores['ref:'+id]||0)+1)
   counts[topic]=Object.fromEntries(Object.entries(scores).sort((a,b)=>b[1]-a[1]).slice(0,64))
   try{
    await storage.put(key,JSON.stringify(counts),{access:'private',addRandomSuffix:false,...(file?{ifMatch:file.blob.etag}:{allowOverwrite:false})})
    return
   }catch(error){if(i===5)throw error}
 }
}
export async function prioritize(storage,question,project,result){
 const topic=tag(question)
 if(project||result.comparison||result.forgeAnswer||result.unsupported||result.records.length<3||topic==='other')return result
 try{
   const scores=(await read(storage)).counts[topic]
   if(!scores)return result
   const score=r=>scores['ref:'+r.id]||0
   const [primary,...others]=result.records
   return {...result,records:[primary,...others.sort((a,b)=>score(b)-score(a))]}
 }catch{return result}
}
