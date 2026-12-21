import React,{useState} from 'react';
import {retrieve,snapshot} from '../data/evidence';
import {Evidence} from './Intelligence';

const samples=[
 ['Networks','What is the difference between Lightchain Mainnet and Testnet?'],
 ['Projects','What is the Light of Hope Pantry?'],
 ['Limits','Is this safe to buy today?']
];
export default function GuideDemo({onOpen}) {
  const [index,select]=useState(0);
  const question=samples[index][1];
  const {records,unsupported}=retrieve(question);
  return <main className="page-wrap guide-demo">
    <span className="eyebrow">LIGHT OF HOPE GUIDE · DIRECTORY DEMO</span>
    <h1>Trace an answer to its sources</h1>
    <p>Explore the {snapshot} directory. This demo runs locally without a wallet or AI credits.</p>
    <div className="guide-choice">{samples.map(([name],i)=><button key={name} aria-pressed={i===index} onClick={()=>select(i)}>{name}</button>)}</div>
    <section aria-live="polite">
      <h2>{question}</h2>
      <p>{unsupported?'Unknown from these sources. A directory listing cannot verify safety or a current price.':index===0?'Use Testnet (8200) for development and Mainnet (9200) for live activity. The faucet provides test tokens. [1] [2]':'Light of Hope Pantry focuses on sharing essentials. Its listing is a developer test entry. [1]'}</p>
      {!unsupported && <Evidence records={records} onOpen={onOpen}/>}
    </section>
    <a href="#ask-guide">Ask your own question →</a>
  </main>;
}
