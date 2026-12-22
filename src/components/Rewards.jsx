import React,{useEffect,useState} from 'react';
import {cycle,lcai,pool,simulateClaim} from '../data/rewards';

function wait(next,now) {
  if(next===null) return 'Starts with the first paid question';
  if(next<=now) return '14-day wait complete';
  const m=Math.ceil((next-now)/60000);
  return Math.floor(m/1440)+'d '+Math.floor(m%1440/60)+'h '+m%60+'m remaining';
}
function Summary({data,now}) {
  return <>
    <dl>
      <dt>Paid questions</dt><dd>{data.count}</dd>
      <dt>Gross fees</dt><dd>{lcai(data.gross)} LCAI</dd>
      <dt>Lightchain · 2.5%</dt><dd>{lcai(data.treasury)} LCAI</dd>
      <dt>Developer · 97.5%</dt><dd>{lcai(data.earned)} LCAI</dd>
      <dt>Unclaimed</dt><dd>{lcai(data.balance)} LCAI</dd>
      <dt>Eligible by time</dt><dd>{lcai(data.available)} LCAI</dd>
    </dl>
    <b>{wait(data.next,now)}</b>
    <h5>Withdrawal history</h5>
    {!data.history.length && <small>No withdrawals yet.</small>}
    {data.history.slice().reverse().map(h=><small key={h.at}>{new Date(h.at).toLocaleString()} · {lcai(h.amount)} LCAI</small>)}
  </>;
}
function Demo() {
  const [state,set]=useState(()=>({count:1,firstAt:Date.now(),offset:0,history:[]}));
  const now=state.firstAt+state.offset;
  const data=pool(state.count,state.firstAt,state.history,now);
  return <section className="reward-demo">
    <b>Simulation · Day {state.offset/86400000}</b>
    <small>Starts with one sample question. Changes stay in this demo.</small>
    <Summary data={data} now={now}/>
    <button onClick={()=>set({...state,count:state.count+1})}>+1 question</button>
    <button onClick={()=>set({...state,offset:state.offset+cycle})}>Skip 14 days</button>
    <button disabled={data.available==='0'} onClick={()=>set(simulateClaim(state,now))}>Simulate withdrawal</button>
  </section>;
}
export default function Rewards({pools}) {
  const [project,select]=useState(pools[0].project);
  const [demo,toggle]=useState(false);
  const [now,tick]=useState(Date.now);
  useEffect(()=>{const id=setInterval(()=>tick(Date.now()),30000);return ()=>clearInterval(id)},[]);
  const data=pools.find(p=>p.project===project)||pools[0];
  return <details className="dev-rewards">
    <summary>Developer rewards · Preview</summary>
    <small>Proposed split of question fees only. Replies and AI chats are excluded. Payments and withdrawals are off.</small>
    <select aria-label="Rewards project" value={data.project} onChange={e=>{select(e.target.value);toggle(false)}}>
      {pools.map(p=><option key={p.project} value={p.project}>{p.name}</option>)}
    </select>
    <Summary data={data} now={now}/>
    <small>One withdrawal per project every 14 days. Unclaimed earnings carry over.</small>
    <button disabled>Withdrawal paused</button>
    <button onClick={()=>toggle(!demo)}>{demo?'Close simulation':'Try simulation'}</button>
    {demo && <Demo/>}
  </details>;
}
