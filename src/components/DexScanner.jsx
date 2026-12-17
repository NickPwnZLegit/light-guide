import React, { useCallback, useEffect, useState } from 'react';
import { Activity, ShieldAlert, RefreshCw, ExternalLink, Waves } from 'lucide-react';

const explorer = 'https://mainnet.lightscan.app/address/';
export default function DexScanner() {
  const [data,setData] = useState(null);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState('');
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const response = await fetch('/api/lightchain-pools');
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Unable to load Lightchain pool data.');
      if (payload.chainId !== 9200) throw new Error('Unexpected network identity. Results blocked.');
      setData(payload);
    } catch (e) { setError(e.message || 'Lightchain data is temporarily unavailable.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  return <section className="dex-scanner">
    <div className="scanner-heading"><div><span className="eyebrow">LIGHTCHAIN MAINNET · CHAIN 9200</span><h1>DEX <em>Scanner</em></h1><p>Pool discovery from Lightchain's own V2 factory. No cross-chain search results.</p></div><div className="scanner-icon"><Activity size={28}/></div></div>
    <div className="scanner-controls scanner-statusbar"><div className="scanner-meta"><span><i className="connection-dot online"/> Direct on-chain read</span><span>{data ? 'Block ' + data.blockNumber.toLocaleString() : 'Awaiting network response'}</span></div><button className="scanner-submit" type="button" onClick={load} disabled={loading}><RefreshCw size={15}/>{loading?'Refreshing':'Refresh pools'}</button></div>
    {error && <div className="scanner-error">{error}<p>Only verified Lightchain Mainnet data is accepted. The scanner will not fall back to another network.</p></div>}
    {loading && !data && <div className="scanner-empty">Reading Lightchain factory and pool contracts…</div>}
    {data && <>
      <div className="scanner-stats"><article><small>Network</small><b>Lightchain Mainnet</b></article><article><small>Factory pools</small><b>{data.totalPools.toLocaleString()}</b></article><article><small>Displayed</small><b>{data.returned}</b></article></div>
      <div className="scanner-results-title"><b>Recently indexed pools</b><span>Latest {data.returned} of {data.totalPools}</span></div>
      {data.pools.length ? <div className="scanner-table-wrap"><div className="scanner-table">
        <div className="scanner-row scanner-head"><span>Pair</span><span>Reserve 0</span><span>Reserve 1</span><span>Pool</span></div>
        {data.pools.map(pool=><div className="scanner-row" key={pool.pair}><span className="scanner-pair"><b>{pool.token0.symbol} / {pool.token1.symbol}</b><small>{pool.token0.address.slice(0,8)}… / {pool.token1.address.slice(0,8)}…</small></span><span>{pool.reserve0}</span><span>{pool.reserve1}</span><a className="scanner-open" href={explorer+pool.pair} target="_blank" rel="noreferrer" aria-label="View pool on Lightchain explorer"><ExternalLink size={15}/></a></div>)}
      </div></div> : <div className="scanner-empty"><Waves size={22}/><p>The factory responded, but no readable pools were returned.</p></div>}
      <p className="scanner-source">Source: <a href={explorer+data.factory} target="_blank" rel="noreferrer">Lightchain V2 factory</a> · {data.source}</p>
      <p className="scanner-source">{data.note}</p>
    </>}
    <div className="scanner-warning"><ShieldAlert size={18}/><p><b>Research boundary.</b> Pool reserves are not USD prices, market capitalization, liquidity quality, or a safety assessment. Verify token contracts independently. Never enter a seed phrase or private key.</p></div>
  </section>;
}
