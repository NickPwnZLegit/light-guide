import React,{useEffect,useState} from 'react';
import {Search,RefreshCw,ChevronDown} from 'lucide-react';
import {loh,lohCreator} from '../data/assets';
import {assets,networks,displayBalance} from '../../lib/lightvault.mjs';
export default function WalletBalances({address}) {
  const [values,setValues]=useState({});
  const [refresh,setRefresh]=useState(0);
  const [query,search]=useState('');
  useEffect(()=>{
    const controller=new AbortController();
    setValues({});
    const fallback=Object.fromEntries(assets.filter(a=>!a.planned).map(a=>[a.key,null]));
    fetch('/api/lightchain/balances',{method:'POST',signal:controller.signal,credentials:'omit',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({address,allAssets:true})}).then(r=>r.ok?r.json():{}).catch(()=>({}))
      .then(data=>{if(!controller.signal.aborted)setValues({...fallback,...data})});
    return ()=>controller.abort();
  },[address,refresh]);
  const shown=assets.filter(t=>[t.symbol,networks[t.chain].name,t.about].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  return <section className="wallet-assets">
    <p>Read-only balances for your connected address across supported networks. No network switch is required. Testnet balances are separate.</p><header>Tokens <button aria-label="Refresh balances" onClick={()=>setRefresh(n=>n+1)}><RefreshCw size={15}/></button></header>
    <label><Search size={16}/><input aria-label="Search tokens" type="search" placeholder="Search token or network" value={query} onChange={e=>search(e.target.value)}/></label>
    {!shown.length && <p>No matching tokens</p>}
    {shown.map(({key,symbol,chain,about,action,url,planned})=><details key={key} className={'coin coin-'+key}>
      <summary><i>{symbol.slice(0,2)}</i><span>{symbol}<small>{networks[chain].name}</small></span>
        <b>{planned?'Planned':key in values?displayBalance(values[key]):'…'}</b><ChevronDown size={14}/></summary>
      {values[key]!=null && <code>{values[key]} {symbol}</code>}
      {!planned&&<a className="asset-action" href={networks[chain].explorer+'/address/'+address} target="_blank" rel="noreferrer">Wallet activity ↗</a>}
      <p>{about} </p>
      {key==='cronos' && <section>
        <small>Token contract</small><a target="_blank" rel="noreferrer" href={'https://cronoscan.com/token/'+loh}>{loh}</a>
        <small>Creator · reference only</small><a target="_blank" rel="noreferrer" href={'https://cronoscan.com/address/'+lohCreator}>{lohCreator}</a>
        <p>Never send funds directly to either address to purchase LOH.</p>
      </section>}
      {url&&<a className="asset-action" href={url} target="_blank" rel="noopener noreferrer">{action} ↗</a>}
    </details>)}
  </section>;
}

