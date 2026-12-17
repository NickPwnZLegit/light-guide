import React, { useState } from 'react';
import { Search, ExternalLink, RefreshCw, Activity, ShieldAlert } from 'lucide-react';

const CHAINS = [
  ['all','All supported chains'],['cronos','Cronos'],['ethereum','Ethereum'],['base','Base'],['solana','Solana'],['bsc','BNB Chain'],['polygon','Polygon'],['arbitrum','Arbitrum'],['optimism','Optimism'],['avalanche','Avalanche']
];
const money = value => {
  const n=Number(value);
  if (!Number.isFinite(n)) return '—';
  if (n>=1) return '$'+n.toLocaleString(undefined,{maximumFractionDigits:2});
  if (n===0) return '$0';
  return '$'+n.toPrecision(4);
};
const compact = value => {
  const n=Number(value);
  if (!Number.isFinite(n)) return '—';
  return '$'+Intl.NumberFormat(undefined,{notation:'compact',maximumFractionDigits:2}).format(n);
};
export default function DexScanner() {
  const [query,setQuery]=useState('');
  const [chain,setChain]=useState('cronos');
  const [pairs,setPairs]=useState([]);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  const [searched,setSearched]=useState(false);
  async function search(event) {
    event?.preventDefault();
    if (!query.trim()) return;
    setLoading(true);setError('');setSearched(true);
    try {
      const response=await fetch('/api/dex/search?q='+encodeURIComponent(query.trim()));
      const payload=await response.json();
      if(!response.ok) throw new Error(payload.error||'Market data is temporarily unavailable.');
      const rows=Array.isArray(payload.pairs)?payload.pairs:[];
      setPairs(chain==='all'?rows:rows.filter(pair=>pair.chainId===chain));
    } catch(e) {setPairs([]);setError(e.message||'Could not load market data.');}
    finally {setLoading(false);}
  }
  const filtered=pairs;
  return <section className="dex-scanner">
    <div className="scanner-heading"><div><span className="eyebrow">PUBLIC ON-CHAIN MARKET DATA</span><h1>DEX <em>Scanner</em></h1><p>Search tokens or pairs and inspect available markets, liquidity, volume, and recent price movement. Research only. No trading or wallet connection.</p></div><div className="scanner-icon"><Activity size={28}/></div></div>
    <form className="scanner-controls" onSubmit={search}>
      <label className="scanner-search"><Search size={18}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search token name, symbol, or pair (e.g. CRO/USDC)" aria-label="Search token or pair"/></label>
      <select value={chain} onChange={e=>setChain(e.target.value)} aria-label="Filter blockchain">{CHAINS.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select>
      <button className="scanner-submit" type="submit" disabled={loading||!query.trim()}>{loading?<RefreshCw className="spin" size={16}/>:<Search size={16}/>} Search</button>
    </form>
    <div className="scanner-meta"><span><span className="live-dot"/> DEX Screener data source</span><span>Search results are not token endorsements.</span></div>
    {error&&<div className="scanner-error">{error}</div>}
    {loading&&<div className="scanner-empty">Searching public market pairs…</div>}
    {!loading&&!error&&searched&&filtered.length===0&&<div className="scanner-empty">No matching pairs found for this search and chain. Try another token or select all supported chains.</div>}
    {!loading&&!searched&&<div className="scanner-empty">Search for a token or pair to see matching markets. Start with CRO, VVS, or a token contract address.</div>}
    {filtered.length>0&&<div className="scanner-table-wrap"><div className="scanner-results-title"><b>{filtered.length} matching markets</b><span>Sorted by reported liquidity</span></div><div className="scanner-table">
      <div className="scanner-row scanner-head"><span>Pair / DEX</span><span>Price</span><span>24h volume</span><span>Liquidity</span><span>24h</span><span></span></div>
      {[...filtered].sort((a,b)=>(b.liquidity?.usd||0)-(a.liquidity?.usd||0)).map((pair,index)=><a className="scanner-row" href={pair.url} target="_blank" rel="noreferrer" key={pair.pairAddress||index}>
        <span className="scanner-pair"><b>{pair.baseToken?.symbol||'?'}/{pair.quoteToken?.symbol||'?'}</b><small>{pair.dexId||'DEX'} · {pair.chainId}</small></span>
        <span>{money(pair.priceUsd)}</span><span>{compact(pair.volume?.h24)}</span><span>{compact(pair.liquidity?.usd)}</span><span className={(pair.priceChange?.h24||0)>=0?'positive':'negative'}>{Number.isFinite(pair.priceChange?.h24)?(pair.priceChange.h24>0?'+':'')+pair.priceChange.h24.toFixed(2)+'%':'—'}</span>
        <span className="scanner-open"><ExternalLink size={14}/></span>
      </a>)}
    </div></div>}
    <div className="scanner-warning"><ShieldAlert size={18}/><p><b>Use caution.</b> Market data can be incomplete, delayed, manipulated, or affected by thin liquidity. Token names and symbols can be copied by impostors. Verify the chain and contract address through official sources. This scanner is informational and does not provide investment advice.</p></div>
    <p className="scanner-source">Market data supplied by <a href="https://dexscreener.com/" target="_blank" rel="noreferrer">DEX Screener</a>. API usage follows its <a href="https://docs.dexscreener.com/api/reference" target="_blank" rel="noreferrer">public API documentation</a>.</p>
  </section>;
}