import React,{useEffect,useState} from 'react';
import {lcai,loh,lohCreator} from '../data/assets';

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
    <article className="loh-asset" aria-label="Light of Hope Project token">
      <header><span>LOH</span> Cronos EVM · Chain 25</header>
      <h3>Light of Hope Project</h3>
      <small>Your LOH balance</small>
      <strong aria-live="polite">{values?.cronos != null ? values.cronos+' LOH' : amount('cronos')}</strong>
      <p>LOH is the community memecoin for Light of Hope. It gives supporters a way to share the project’s mission of connecting people facing poverty or homelessness with encouragement and practical help.</p>
      <p>Buying LOH is a token trade. It does not make a donation, grant admin access or pay for Guide AI questions.</p>
      <details>
        <summary>Token contract and creator</summary>
        <dl>
          <dt>LOH contract · Cronos</dt>
          <dd><a target="_blank" rel="noopener noreferrer" href={'https://cronoscan.com/token/'+loh}>{loh}</a></dd>
          <dt>Creator wallet · for reference only</dt>
          <dd><a target="_blank" rel="noopener noreferrer" href={'https://cronoscan.com/address/'+lohCreator}>{lohCreator}</a></dd>
        </dl>
        <p>Check the contract before trading. Never send funds directly to either address to buy LOH.</p>
      </details>
      <a className="loh-buy" target="_blank" rel="noopener noreferrer" href={'https://launch.cronos.com/token/'+loh}>Buy LOH on Cronos Launch ↗</a>
      <small>Use CRO on Cronos. Review the LOH amount and fees on Cronos Launch before confirming in your wallet.</small>
    </article>
    <small>Trades open on external sites. Check the network, token and fees. Ethereum LCAI stays on Ethereum until bridged.</small>
  </section>;
}
