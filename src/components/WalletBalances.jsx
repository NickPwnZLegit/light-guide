import React,{useEffect,useState} from 'react';
import {lcai,loh} from '../data/assets';

export default function WalletBalances({address}) {
  const [values,setValues]=useState(null);
  const [refresh,setRefresh]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    setValues(null);
    fetch('/api/lightchain/balances',{method:'POST',signal:controller.signal,
      headers:{'Content-Type':'application/json'},body:JSON.stringify({address})})
      .then(r=>r.ok?r.json():{}).then(data=>{if(!controller.signal.aborted)setValues(data)})
      .catch(()=>{if(!controller.signal.aborted)setValues({})});
    return ()=>controller.abort();
  },[address,refresh]);
  const amount=key=>!values?'Reading…':values[key]??'Unavailable';
  return <section className="wallet-holdings" aria-label="Connected wallet">
    <div><strong>Wallet balances</strong><button disabled={!values} onClick={()=>setRefresh(n=>n+1)}>Refresh</button></div>
    <div><span>LCAI · Lightchain Mainnet</span><b>{amount('mainnet')}</b><a target="_blank" rel="noopener noreferrer" href="https://bridge.lightchain.ai/">Bridge LCAI ↗</a></div>
    <div><span>LCAI · Ethereum</span><b>{amount('ethereum')}</b><a target="_blank" rel="noopener noreferrer" href={'https://app.uniswap.org/explore/tokens/ethereum/'+lcai}>Buy on Uniswap ↗</a></div>
    <div><span>LOH · Cronos</span><b>{amount('cronos')}</b><a target="_blank" rel="noopener noreferrer" href={'https://launch.cronos.com/token/'+loh}>Open Cronos Launch ↗</a></div>
    <small>Trades open on external sites. Check the network, token and fees. Ethereum LCAI stays on Ethereum until bridged.</small>
  </section>;
}
