import { projects } from './projects.js';
import { categories } from './categories.js';

// Date of the Guide snapshot, not a live check of external services.
export const snapshot = '21 Dec 2026';
const info = [
  { name:'Lightchain networks', summary:'Lightchain Mainnet uses chain ID 9200. Testnet uses 8200 for development. Ethereum is an external network.', tags:'mainnet testnet chain id external ethereum 9200 8200', website:'https://docs.lightchain.ai/docs/getting-started/mainnet/mainnet-overview' },
  { name:'DEX Scanner', summary:'The Guide reads Lightchain Mainnet pool data. If the chain ID differs from 9200, the preview blocks the data. You cannot trade here.', tags:'dex scanner swap pools market trading', route:'#dex-scanner' },
  { name:'Directory review', summary:'New submissions require evidence of Lightchain integration and approval from both the Guide developer and Lightchain. Developer test entries are separate from Hub listings. A listing does not establish safety.', tags:'submit listing approval review verified endorsement project submission', route:'#submit-project' }
];
export function network(p) {
  if (p.name==='Lightchain networks') return 'Mainnet · 9200 / Testnet · 8200';
  if (p.id === 'lcai-faucet') return 'Testnet · 8200';
  if (p.id === 'lightchain-bridge') return 'Ethereum (external) ↔ Mainnet · 9200';
  if (p.id === 'lightchain-explorer' || p.route === '#dex-scanner') return 'Mainnet · 9200';
  return p.id ? 'Deployment unconfirmed' : 'Guide reference';
}
const words = s => s.toLowerCase().match(/[a-z0-9]+/g) || [];
const skip = new Set(words('a an the and or on in to what which how do does is it this that for of about help me learn show can i you where are my project projects find please tell with'));
export function retrieve(question, projectId) {
  const q = words(question).join(' ');
  const terms = [...new Set(words(q).filter(w => !skip.has(w)))];
  const unsupported = /\b(safe|safest|audit\w*|price\w*|balance\w*|apy|apr|profit\w*|live|today|current|address\w*|scam|buy|sell|guarantee\w*)\b/.test(q);
  const project = projects.find(p => p.id === projectId);
  if (!project && /\bmainnet\b/.test(q) && /\btestnet\b/.test(q))
    return {unsupported,records:[info[0],...['lcai-faucet','lightchain-explorer'].map(id=>projects.find(p=>p.id===id))]};
  const ranked = [...info,...projects].map(p => {
    const tags = p.tags || categories.filter(c => p.categoryIds.includes(c.id)).map(c=>c.name).join(' ');
    const keys = words(p.name+' '+tags);
    const body = words(p.summary);
    const score = terms.reduce((n,t)=> n + (keys.includes(t)?4:body.includes(t)?1:0),0);
    return {p, score:score + ((' '+q+' ').includes(' '+words(p.name).join(' ')+' ') ? 30 : 0)};
  }).filter(x=>x.score).sort((a,b)=>b.score-a.score);
  return {unsupported, records:project ? [project] : ranked.slice(0,4).map(x=>x.p)};
}
