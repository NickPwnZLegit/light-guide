import React,{useEffect,useState} from 'react';
import {Search,RefreshCw,ChevronDown} from 'lucide-react';
import {lcai,loh,lohCreator} from '../data/assets';

const tokens=[
 ['mainnet','LCAI','Lightchain Mainnet','Native Lightchain currency. Used for gas and network services.','Bridge LCAI','https://bridge.lightchain.ai/'],
 ['ethereum','LCAI','Ethereum','Ethereum LCAI stays on Ethereum until bridged. Check the network and ETH fees.','Buy on Uniswap','https://app.uniswap.org/explore/tokens/ethereum/'+lcai],
 ['cronos','LOH','Cronos','Light of Hope Project is a community memecoin supporting awareness of poverty and homelessness. Buying LOH is a trade, not a donation. Use CRO on Cronos and verify the contract and fees.','Buy LOH on Cronos Launch','https://launch.cronos.com/token/'+loh],
 ['eth','ETH','Ethereum','Native currency used for Ethereum network fees.'],
 ['usdc','USDC','Ethereum','USDC on Ethereum Mainnet.','View contract','https://etherscan.io/token/0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48'],
 ['cro','CRO','Cronos','Native Cronos network currency.'],
 ['testnet','LCAI','Lightchain Testnet','Test-only currency, no monetary value.'],
 ['hope','HOPE','Lightchain','Light of Hope utility token for future humanitarian support.',null,null,true],
 ['eden','EDEN','Lightchain','EdenNetwork identity and governance token.',null,null,true],
 ['pwnz','PWNZ','Lightchain','Gaming and creator token for PwnZ Network.',null,null,true]
];
function compact(value){
  if(value==null)return 'Unavailable';
  if(Number(value)>0 && Number(value)<0.000001)return '<0.000001';
  return Number(value).toLocaleString(undefined,{maximumFractionDigits:6});
}
export default function WalletBalances({address}) {
  const [values,setValues]=useState({});
  const [refresh,setRefresh]=useState(0);
  const [query,search]=useState('');
  useEffect(()=>{
    const controller=new AbortController();
    setValues({});
    for(const includeVault of [false,true]){
      const fallback=includeVault?{eth:null,usdc:null,cro:null,testnet:null}:{mainnet:null,ethereum:null,cronos:null};
      fetch('/api/lightchain/balances',{method:'POST',signal:controller.signal,headers:{'Content-Type':'application/json'},
        body:JSON.stringify({address,includeVault})}).then(r=>r.ok?r.json():{}).catch(()=>({}))
        .then(data=>{if(!controller.signal.aborted)setValues(old=>({...old,...fallback,...data}))});
    }
    return ()=>controller.abort();
  },[address,refresh]);
  const shown=tokens.filter(t=>t.slice(1,4).join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  return <section className="wallet-assets">
    <p>Read-only balances for your connected address across supported networks. No network switch is required. Testnet balances are separate.</p><header>Tokens <button aria-label="Refresh balances" onClick={()=>setRefresh(n=>n+1)}><RefreshCw size={15}/></button></header>
    <label><Search size={16}/><input aria-label="Search tokens" type="search" placeholder="Search token or network" value={query} onChange={e=>search(e.target.value)}/></label>
    {!shown.length && <p>No matching tokens</p>}
    {shown.map(([key,symbol,network,about,action,url,planned])=><details key={key} className={'coin coin-'+key}>
      <summary><i>{symbol.slice(0,2)}</i><span>{symbol}<small>{network}</small></span>
        <b>{planned?'Planned':key in values?compact(values[key]):'…'}</b><ChevronDown size={14}/></summary>
      {values[key]!=null && <code>{values[key]} {symbol}</code>}
      <p>{about} {planned && 'No Lightchain contract is listed yet.'}</p>
      {key==='cronos' && <section>
        <small>Token contract</small><a target="_blank" rel="noreferrer" href={'https://cronoscan.com/token/'+loh}>{loh}</a>
        <small>Creator · reference only</small><a target="_blank" rel="noreferrer" href={'https://cronoscan.com/address/'+lohCreator}>{lohCreator}</a>
        <p>Never send funds directly to either address to purchase LOH.</p>
      </section>}
      {url&&<a className="asset-action" href={url} target="_blank" rel="noopener noreferrer">{action} ↗</a>}
    </details>)}
  </section>;
}

