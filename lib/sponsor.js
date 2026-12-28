import {Interface,id,isAddress,ZeroAddress} from 'ethers'
const ceiling=20000000000000000n
const candidates=['llama3-8b','gemma4:e2b','glm-4.7-flash','qwen3-vl:8b']
export function capacity(env=process.env){
  const cap=Number(env.GUIDE_SPONSORED_CALLS_PER_DAY)
  return env.GUIDE_SPONSOR_ENABLED==='true' && env.LIGHTCHAIN_API_KEY &&
    isAddress(env.GUIDE_AI_CONFIG||'') && env.GUIDE_AI_CONFIG!==ZeroAddress &&
    Number.isSafeInteger(cap)&&cap>0&&cap<=50000?cap:0
}
export async function cheapest(models,read=readFee){
  const choices=await Promise.all(candidates.filter(name=>models.some(m=>m.id===name)).map(async name=>{
    const fee=await read(name)
    return {name,fee}
  }))
  return choices.filter(x=>typeof x.fee==='bigint'&&x.fee>0n&&x.fee<=ceiling)
    .sort((a,b)=>Number(a.fee-b.fee))[0]?.name
}
async function readFee(name){
  const abi=new Interface(['function getModelFee(bytes32) view returns(uint256)'])
  const data=abi.encodeFunctionData('getModelFee',[id(name)])
  const r=await fetch('https://rpc.mainnet.lightchain.ai',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({jsonrpc:'2.0',id:1,method:'eth_call',params:[{to:process.env.GUIDE_AI_CONFIG,data},'latest']}),
    signal:AbortSignal.timeout(6000),cache:'no-store'})
  if(!r.ok)throw Error('Fee unavailable')
  return abi.decodeFunctionResult('getModelFee',(await r.json()).result)[0]
}
