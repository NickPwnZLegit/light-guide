import React, {useState} from 'react';
import {Compass, ArrowUpRight, Blocks, Waves} from 'lucide-react';
import {network,snapshot} from '../data/evidence';
import {projects} from '../data/projects';

const paths = [
  [Compass,'Explore the community','Discover social, gaming and food communities across the ecosystem.',['light-of-hope-social','pwnz','lighttable']],
  [Blocks,'Build on Testnet','Explore the browser IDE and find the faucet for Testnet development tokens.',['lightchain-ide','lcai-faucet']],
  [Waves,'Read Mainnet data','Look up activity in the explorer, then inspect pools in the scanner.',['lightchain-explorer','scanner']]
];

export function Evidence({records,onOpen,replies=[]}) {
  return <div className="evidence">{records.map((p,i)=><article key={p.name}>
    <strong>[{i+1}] {p.name}</strong>
    {!p.testnetUrl && <p>{p.summary}</p>}{p.planned && <p>Plans · {p.planned.join(" ")}</p>}
    <small>{network(p)} · {p.sourceLabel || 'Guide notes'} · Snapshot {p.reviewedAt||snapshot}</small>
    {p.testnetUrl && <a href={p.testnetUrl} target="_blank" rel="noreferrer">Testnet gas and faucet ↗</a>}
    {p.website && p.sourceUrl && <a href={p.website} target="_blank" rel="noreferrer">Project website ↗</a>}
    {p.id && <button onClick={()=>p.route?.startsWith('#forge')?location.hash=p.route:onOpen(p)}>View record →</button>}
    {(p.sourceUrl || p.route || p.website) && <a href={p.sourceUrl || p.route || p.website}>{p.sourceUrl?(p.listingType==='lightchain-hub'?'Hub':'Public source'):p.route?'Open tool':'Network documentation'} ↗</a>}
  </article>)}{replies.map((r,i)=><article key={r.id}>
    <strong>[{records.length+i+1}] {r.name} · {r.role==='website'?'Public website excerpt':r.role==='administrator'?'Administrator answer':r.role==='creator'?'Creator reply':r.role==='metadata'?'Creator metadata':'Developer reply'}</strong>
    <small>{r.date.slice(0,10)} · UTC</small><p>{r.excerpt}</p>{r.source&&<a href={r.source} target="_blank" rel="noreferrer">{r.role==='website'?'Original public page ↗':r.role==='metadata'?'Token contract ↗':'Reviewed public source ↗'}</a>}
    <button onClick={()=>{location.hash=r.project.startsWith('forge:')?'forge/'+r.project.slice(6):'project/'+r.project+'/qa';requestAnimationFrame(()=>document.querySelector('.ask-devs:not(.dev-inbox)')?.scrollIntoView())}}>View project discussion →</button>
  </article>)}</div>;
}

export default function Intelligence({onOpen,home=false}) {
  const [path,setPath] = useState(0);
  if(home)return <section className="intel home-intro">
    <div className="sky">
      <div className="orbits" aria-hidden="true"><i/><i/><i/><b>✦</b></div>
      <span className="eyebrow">LIGHT GUIDE</span>
      <h1>Ask <em>Lightchain</em></h1>
      <div className="ask-options">
        <a href="#guide">Free Guide <ArrowUpRight size={16}/></a>
        <a href="#chatbot">Sponsored AI <ArrowUpRight size={16}/></a>
      </div>
    </div>
  </section>
  return <section className="intel explore-paths">
    <div className="paths" id="learn">{paths.map(([Icon,name],i)=><button key={name} aria-pressed={path===i} onClick={()=>setPath(i)}><Icon aria-hidden="true" size={17}/>{['Community','Testnet','Mainnet'][i]}</button>)}</div>
    <div className="steps"><p>{paths[path][2]}</p>{paths[path][3].map((id,i)=>{
      const p = projects.find(item=>item.id===id);
      return <button key={id} onClick={()=>p?onOpen(p):location.hash='dex-scanner'}>{i+1}. {p?.name || 'DEX Scanner'} ↗</button>;
    })}</div>
  </section>;
}


