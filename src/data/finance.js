import {parseEther,formatEther,getAddress,Interface,id} from 'ethers'
export const services={
 chat:'Advanced Intelligence question',membership:'30-day Intelligence pass',dev:'Ask the Devs',
 campaign:'Sponsored Academy quest',listing:'Featured project placement',analytics:'Developer analytics',
 tip:'Community tip',certificate:'Certificate mint',bounty:'Developer bounty',report:'AI project report',
 contract:'Smart contract explanation',docs:'Documentation support',support:'Project support assistant',
 sentiment:'Community feedback summary',course:'Custom lesson',assistant:'Project knowledge assistant'
}
export const buckets=['Ecosystem treasury','Community rewards','Staking reserve','Operations','Proposed burn reserve']
export function split(wei){
 const parts=[40n,25n,15n,15n,5n].map(x=>wei*x/100n)
 parts[0]+=wei-parts.reduce((a,b)=>a+b,0n)
 return parts
}
export function amount(text){
 if(typeof text!=='string'||!/^\d{1,12}(?:\.\d{1,18})?$/.test(text)||parseEther(text)<=0n)throw Error('Enter a positive LCAI amount with up to 18 decimal places.')
 return parseEther(text)
}
export function scenario(service,text,slots){
 if(!Object.hasOwn(services,service))throw Error('Select a service.')
 const total=amount(text)
 const campaign=['campaign','bounty'].includes(service)
 if(campaign&&(!Number.isInteger(slots)||slots<1||slots>10000))throw Error('Choose 1 to 10,000 recipients.')
 const fee=campaign?total/10n:service==='tip'?0n:total
 const count=campaign?BigInt(slots):1n
 const each=(total-fee)/count
 if(campaign&&!each)throw Error('Increase the budget or reduce recipients.')
 return {total,fee,each,remainder:(total-fee)%count,parts:split(fee)}
}
export function quote(x,y,input,bps=30){
 if(![x,y,input].every(n=>Number.isFinite(n)&&n>0)||!Number.isInteger(bps)||bps<0||bps>=10000)return null
 const net=input*(1-bps/10000),out=y*net/(x+net)
 if(!Number.isFinite(out)||out<=0||out>=y)return null
 return {out,impact:100*net/(x+net),fee:input-net}
}
export const checkoutABI=['function pay(bytes32 invoice,bytes32 service) payable','event Paid(bytes32 indexed invoice,address indexed payer,bytes32 service,uint256 amount)']
export const checkout=new Interface(checkoutABI)
// Restricted to the isolated development chain and Lightchain Testnet. No Mainnet fallback.
export async function walletPayment(provider,invoice){
 const {chainId,payer,contract,reference,service,value,expires}=invoice
 if(![31337,8200].includes(chainId)||!Object.hasOwn(services,service)||!Number.isSafeInteger(expires)||expires<=Date.now())throw Error('Checkout closed or expired.')
 const chain=Number(await provider.request({method:'eth_chainId'}))
 const accounts=await provider.request({method:'eth_accounts'})
 if(chain!==chainId||getAddress(accounts[0])!==getAddress(payer))throw Error('Wallet or network changed.')
 const tx={from:getAddress(payer),to:getAddress(contract),value:'0x'+amount(value).toString(16),data:checkout.encodeFunctionData('pay',[reference,id(service)])}
 tx.gas=await provider.request({method:'eth_estimateGas',params:[tx]})
 if(Number(await provider.request({method:'eth_chainId'}))!==chainId)throw Error('Network changed.')
 return provider.request({method:'eth_sendTransaction',params:[tx]})
}
export const display=n=>formatEther(n)
