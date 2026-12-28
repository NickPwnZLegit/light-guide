import {maxSponsored,utcDay,allowances} from './chatDay.js'
import {createHash} from 'node:crypto'

const walletKey=(day,address)=>createHash('sha256').update(day+address.toLowerCase()).digest('hex')

// One conditional write reserves both a wallet slot and the shared sponsor budget.
// Never retry a dispatched model call. A timeout may still have incurred a fee.
export async function reserveDaily(storage,address,kind,cap=0,now=new Date()){
  if(!/^0x[0-9a-f]{40}$/i.test(address)||!['free','sponsored'].includes(kind))throw Error('Invalid reservation')
  const day=utcDay(now)
  if(Number.isSafeInteger(cap))cap=Math.min(maxSponsored,cap)
  const id=walletKey(day,address)
  const paid=kind==='sponsored', limit=paid?1:5
  const path=allowances+day+'/'+(paid?'sponsored':'free-'+id.slice(0,2))+'.json'
  for(let attempt=0;attempt<6;attempt++){
    const file=await storage.get(path,{access:'private',useCache:false})
    const state=file?await new Response(file.stream).json():{counts:{},total:0}
    const used=state.counts[id]??0
    if((file&&!file.blob.etag)||!Number.isSafeInteger(used)||used<0||used>limit||!Number.isSafeInteger(state.total)||state.total<0)throw Error('Invalid allowance')
    const exhausted=paid&&(!Number.isSafeInteger(cap)||state.total>=cap)
    if(used>=limit||exhausted)return {day,kind,accepted:false,remaining:limit-used,exhausted}
    state.counts[id]=used+1
    state.total++
    try{
      await storage.put(path,JSON.stringify(state),{access:'private',addRandomSuffix:false,...(file?{ifMatch:file.blob.etag}:{allowOverwrite:false})})
      return {day,kind,accepted:true,remaining:limit-used-1}
    }catch(error){if(attempt===5)throw error}
  }
}

export async function sharedRemaining(storage,now=Date.now()){
 return (await dailyStatus(storage,null,true,now)).remaining
}

// Read the same daily records used for atomic reservations. Never accept an address from the query string.
export async function dailyStatus(storage,address,enabled,now=Date.now()){
 const day=utcDay(now)
 const id=address?walletKey(day,address):null
 const read=async key=>{
   const file=await storage.get(allowances+day+'/'+key+'.json',{access:'private',useCache:false})
   return file?await new Response(file.stream).json():{counts:{},total:0}
 }
 const [shared,free]=await Promise.all([enabled?read('sponsored'):null,id?read('free-'+id.slice(0,2)):null])
 function left(used,limit){
   if(!Number.isSafeInteger(used)||used<0)throw Error('Invalid usage count')
   return Math.max(0,limit-used)
 }
 return {enabled,day,remaining:enabled?left(shared.total,maxSponsored):0,
   wallet:id?{free:left(free.counts[id]??0,5),sponsored:enabled?left(shared.counts[id]??0,1):null}:null}
}
