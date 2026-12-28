import {createHash} from 'node:crypto'

// One conditional write reserves both a wallet slot and the shared sponsor budget.
// Never retry a dispatched model call. A timeout may still have incurred a fee.
export async function reserveDaily(storage,address,kind,cap=0,now=new Date()){
  if(!/^0x[0-9a-f]{40}$/i.test(address)||!['free','sponsored'].includes(kind))throw Error('Invalid reservation')
  const day=now.toISOString().slice(0,10)
  const id=createHash('sha256').update(day+address.toLowerCase()).digest('hex')
  const paid=kind==='sponsored', limit=paid?1:5
  const path='guide-ai/allowances/'+day+'/'+(paid?'sponsored':'free-'+id.slice(0,2))+'.json'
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
