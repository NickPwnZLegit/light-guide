import {courses} from './academy.js'
const finance={
 give:'A donation would send the full amount to a verified project payout wallet. The donor pays network gas separately. The Guide does not control gas distribution. A listing alone does not qualify a recipient.',
 trade:'The simulator estimates output from pool reserves using a constant-product formula. Larger trades relative to liquidity move the price more. The assumed 0.3% fee may differ from the actual pool. Quotes cannot be executed.',
 earn:'The example divides 90% of a sponsor budget among approved participants and reserves 10% as a service fee. Actual rewards and eligibility require project approval.',
 stake:'The examples lock principal for 30, 90, 180 or 365 days. No yield is promised. Network workers and validators have separate operational requirements.',
 services:'Advanced chat, project services and monthly passes are proposals. Basic directory questions still require a connected wallet and do not charge LCAI.',
 history:'Saved examples are local to this browser. A saved example does not prove payment. On-chain history requires a verified receipt.'
}
export function reference(text){
 const prefix=text.split(' — ')[0]
 const c=courses.find(x=>prefix.endsWith(' · '+x.title))
 if(c)return {name:c.title,summary:c.lesson+' Practice: '+c.exercise,route:'#academy/'+c.id}
 const key=prefix.match(/^Light Finance (\w+)$/)?.[1]
 if(!Object.hasOwn(finance,key))return null
 return {name:'Light Finance · '+({give:'Donations',trade:'Markets',stake:'Staking',earn:'Learn & earn',history:'Activity',services:'Payments'})[key],summary:finance[key]+' Simulation only. Transfers are locked. Payments, staking and trading are not active.',route:'#finance/'+key}
}
