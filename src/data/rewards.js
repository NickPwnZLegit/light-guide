import {fee} from './questions.js';
export const cycle=14*86400000;
const scale=10n**18n;
const unit=BigInt(fee.split('.')[1].padEnd(18,'0'));
export function lcai(value) {
  const n=BigInt(value);
  const fraction=(n%scale).toString().padStart(18,'0').replace(/0+$/,'');
  return String(n/scale)+(fraction?'.'+fraction:'');
}
export function pool(count,firstAt,history=[],now=Date.now()) {
  if (!Number.isSafeInteger(count)||count<0||(count && !Number.isSafeInteger(firstAt))) throw Error('Invalid pool');
  const gross=unit*BigInt(count);
  const treasury=gross*250n/10000n;
  const earned=gross-treasury;
  let balance=earned, next=count?firstAt+cycle:null;
  for(const {at,amount} of history) {
    if (!Number.isSafeInteger(at)||at<next||at>now||BigInt(amount)<=0n||BigInt(amount)>balance)
      throw Error('Invalid withdrawal');
    balance-=BigInt(amount);
    next=at+cycle;
  }
  const available=next!==null && now>=next ? balance : 0n;
  return {count,gross:String(gross),earned:String(earned),treasury:String(treasury),
    balance:String(balance),available:String(available),next,history};
}
export function simulateClaim(state,now) {
  const current=pool(state.count,state.firstAt,state.history,now);
  if (current.available==='0') throw Error('No rewards available');
  return {...state,history:[...state.history,{at:now,amount:current.available}]};
}
