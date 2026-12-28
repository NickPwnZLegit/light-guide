import React from 'react';
import {Wallet,ShieldCheck} from 'lucide-react';
import {useWallet} from './WalletContext';
import WalletBalances from './WalletBalances';
import {assets,networks} from '../../lib/lightvault.mjs';

export default function LightVault(){
 const {connection,openWallet}=useWallet();
 return <main className="page-wrap" id="lightvault">
  <section className="lg6 vault-guide">
   <span className="eyebrow">YOUR LIGHT GUIDE WALLET</span>
   <h1><Wallet size={26}/> LightVault</h1>
   <p><a href="#forge">Explore Forge tokens and check individual holdings →</a></p>
   <p>See your supported tokens across Lightchain and Ethereum in one read-only view. No chain switch needed.</p>
   <article><h3><ShieldCheck size={18}/> Separate wallet access</h3><p>This wallet connection is only for Light Guide. It does not sign you into Light of Hope, EdenNetwork or PwnZ, create an ecosystem account or grant their permissions. No assets are moved.</p></article>
   {connection?<><p>Connected address</p><code>{connection.address}</code><div className="links8"><button onClick={openWallet}>Manage Guide wallet</button></div><WalletBalances key={connection.address} address={connection.address}/></>:<>
    <button onClick={openWallet}>Connect your Light Guide wallet</button>
    <h3>Supported assets</h3><div className="vault-catalog">{assets.map(a=><article key={a.key}><strong>{a.symbol}</strong> <small>{networks[a.chain].name}</small><p>{a.planned?'Planned · contract not verified':a.testnet?'Test-only · no monetary value':'Read-only balance'}</p></article>)}</div>
   </>}
   <p><a href="#project/lightvault/qa">Ask the Devs →</a> · <a href="#project/lightvault/intelligence">Ask Intelligence →</a></p>
  </section>
 </main>
}
