import {randomBytes} from 'node:crypto'
import {getAddress,id} from 'ethers'
import {services,amount,checkout} from '../src/data/finance.js'
export const closed={enabled:false,reason:'Payments are closed pending Lightchain takeover.'}
// Isolated integration harness. No public route can issue an invoice in this release.
export function createInvoice(config,verifiedWallet,service,now=Date.now()){
 if(![8200,31337].includes(config.chainId)||!Object.hasOwn(services,service))throw Error('Closed')
 const value=config.prices[service]
 amount(value)
 return {service,chainId:config.chainId,contract:getAddress(config.contract),payer:getAddress(verifiedWallet),reference:'0x'+randomBytes(32).toString('hex'),value,expires:now+300000}
}
export async function settle(invoice,hash,rpc,storage){
 if(![8200,31337].includes(invoice.chainId)||!/^0x[a-f0-9]{64}$/i.test(hash)||Number(await rpc('eth_chainId',[]))!==invoice.chainId)throw Error('Wrong network or hash')
 const receipt=await rpc('eth_getTransactionReceipt',[hash])
 if(!receipt||Number(receipt.status)!==1||receipt.transactionHash!==hash||getAddress(receipt.to)!==invoice.contract||getAddress(receipt.from)!==invoice.payer)throw Error('Payment unconfirmed')
 const block=await rpc('eth_getBlockByNumber',[receipt.blockNumber,false])
 const final=await rpc('eth_getBlockByNumber',['finalized',false])
 if(!block||block.hash!==receipt.blockHash||!final||BigInt(final.number)<BigInt(receipt.blockNumber)||!Number.isFinite(Number(block.timestamp))||Number(block.timestamp)*1000>=invoice.expires)throw Error('Expired or unfinalized')
 if(!receipt.logs.some(log=>{
  if(getAddress(log.address)!==invoice.contract)return false
  const event=checkout.parseLog(log)
  return event?.name==='Paid'&&event.args.invoice===invoice.reference&&event.args.payer===invoice.payer&&event.args.service===id(invoice.service)&&event.args.amount===amount(invoice.value)
 }))throw Error('Invoice mismatch')
 await storage.put('guide-test-checkout/'+invoice.chainId+'/'+invoice.reference+'.json',JSON.stringify({hash,invoice}),{access:'private',allowOverwrite:false,addRandomSuffix:false})
 return {paid:true,service:invoice.service}
}
