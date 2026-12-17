import React from 'react';
import { Activity, ShieldAlert } from 'lucide-react';

export default function DexScanner() {
  return <section className="dex-scanner">
    <div className="scanner-heading"><div><span className="eyebrow">LIGHTCHAIN MARKET DATA</span><h1>DEX <em>Scanner</em></h1><p>Lightchain-only market discovery. Other networks are intentionally excluded.</p></div><div className="scanner-icon"><Activity size={28}/></div></div>
    <div className="scanner-empty">
      <b>Lightchain market-data integration is not enabled yet.</b>
      <p>The current public DEX Screener search endpoint returns markets across multiple chains and does not provide a verified Lightchain-only feed in this prototype. We will not display Ethereum, Cronos, Solana, or other network results as Lightchain markets.</p>
      <p>The scanner will activate when a reliable Lightchain-compatible market-data source and chain identifier are confirmed.</p>
    </div>
    <div className="scanner-warning"><ShieldAlert size={18}/><p><b>Research boundary.</b> Market data is informational, not project approval or a security audit. Never enter a seed phrase or private key.</p></div>
  </section>;
}
