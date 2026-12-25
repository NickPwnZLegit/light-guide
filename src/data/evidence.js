import { projects } from './projects.js';
import { categories } from './categories.js';

// Date of the Guide snapshot, not a live check of external services.
export const snapshot = '25 Dec 2026';
const info = [
  { name:'Lightchain networks', summary:'Mainnet (9200) is the production network. Native LCAI has real value and pays transaction fees. Testnet (8200) is a separate development network. Its free faucet LCAI pays test gas, has no monetary value and cannot move to Mainnet. Each network has independent balances, contracts and transaction history. Check the wallet network and use the matching explorer.', testnetUrl:'https://docs.lightchain.ai/docs/getting-started/testnet/faucet', tags:'mainnet testnet chain id external ethereum 9200 8200', website:'https://docs.lightchain.ai/docs/getting-started/mainnet/mainnet-overview' },
  { name:'DEX Scanner', summary:'The Guide reads Lightchain Mainnet pool data. If the chain ID differs from 9200, the preview blocks the data. You cannot trade here.', tags:'dex scanner swap pools market trading', route:'#dex-scanner' },
  { name:'Directory review', summary:'New submissions require evidence of Lightchain integration and approval from both the Guide developer and Lightchain. Developer test entries are separate from Hub listings. A listing does not establish safety.', tags:'submit listing approval review verified endorsement project submission', route:'#submit-project' }
];
export function network(p) {
  if (p.name==='Lightchain networks') return 'Mainnet · 9200 / Testnet · 8200';
  if (p.id === 'lcai-faucet') return 'Testnet · 8200';
  if (p.id === 'lightchain-bridge') return 'Ethereum (external) ↔ Mainnet · 9200';
  if (p.id === 'lightchain-explorer' || p.route === '#dex-scanner') return 'Mainnet · 9200';
  if(p.deployment)return p.deployment;
  return p.id ? 'Deployment unconfirmed' : 'Guide reference';
}
const words = s => s.toLowerCase().match(/[a-z0-9]+/g) || [];
const skip = new Set(words('a an the and or on in to what which how do does is it this that for of about help me learn show can i you where are my project projects find please tell with'));
export function retrieve(question, projectId) {
  const q = words(question).join(' ');
  const terms = [...new Set(words(q).filter(w => !skip.has(w)))];
  const walletFeature = (projectId==='lightvault'||/\blightvault\b/.test(q)) && /\b(wallet|tokens?|balances?|assets?)\b/.test(q) && /\b(see|view|display|show|support|read|available|which|what|can)\b/.test(q) && !/\b(how much|how many|my balances?|price\w*|worth|safe\w*|audit\w*|scam|buy|sell|profit\w*|apy|apr|address\w*|guarantee\w*)\b/.test(q);
  const unsupported = !walletFeature && /\b(safe|safest|audit\w*|price\w*|balance\w*|apy|apr|profit\w*|live|today|current|address\w*|scam|buy|sell|guarantee\w*)\b/.test(q);
  const project = projects.find(p => p.id === projectId);
  if (/\b(main ?net|9200)\b/.test(q) && /\b(test ?net|8200)\b/.test(q))
    return {unsupported,records:[info[0],...['lcai-faucet','lightchain-explorer'].map(id=>projects.find(p=>p.id===id))]};
  const ranked = [...info,...projects].map(p => {
    const tags = p.tags || categories.filter(c => p.categoryIds.includes(c.id)).map(c=>c.name).join(' ');
    const keys = words([p.name,tags,...(p.aliases||[]),...(p.topics||[])].join(' '));
    const body = words([p.summary,p.description,...(p.available||[]),...(p.planned||[])].join(' '));
    const score = terms.reduce((n,t)=> n + (keys.includes(t)?4:body.includes(t)?1:0),0);
    const exactName=[p.name,...(p.aliases||[])].some(n=>(' '+q+' ').includes(' '+words(n).join(' ')+' '));
    const topicScore=(p.topics||[]).reduce((n,t)=>n+((' '+q+' ').includes(' '+words(t).join(' ')+' ')?12:0),0);
    return {p, score:score + (exactName?30:0)+topicScore};
  }).filter(x=>x.score).sort((a,b)=>b.score-a.score);
  return {unsupported, records:project ? [project] : ranked.slice(0,4).map(x=>x.p)};
}

export function explain(question,records) {
  const p=records[0];
  if(!p)return 'Unknown from these sources.';
  if(p.name==='Lightchain networks' && records[1]?.id==='lcai-faucet')return [
    'Choose Testnet to practice and Mainnet when you intend to use real LCAI. [1]',
    'Testnet · 8200 — Get free test LCAI from the faucet to pay gas while trying a transfer or deploying a practice contract. These tokens have no monetary value and cannot be moved to Mainnet. [1] [2]',
    'Mainnet · 9200 — This is the production network. Transfers use real LCAI, and transaction fees are paid in native LCAI. Check activity in the Mainnet explorer. [1] [3]',
    'Example — If you receive 10 test LCAI and switch your wallet to Mainnet, those 10 tokens stay on Testnet. The same wallet address can show different balances. Check the chain ID before confirming a transaction. [1]'
  ].join('\n\n');
  if(p.id && /\b(planned|plans|roadmap|future)\b/i.test(question))return p.planned.join(' ')+' [1]';
  if(p.id==='lightvault' && /\b(tokens?|balances?|wallet|assets?)\b/i.test(question))return p.available.join(' ')+' '+p.planned.join(' ')+' [1]';
  if(p.id && /\b(available|features)\b/i.test(question))return p.available.join(' ')+' [1]';
  return (p.description||p.summary)+' [1]';
}


// Discovery labels describe a platform's focus, not verified availability.
export function discoveryIntent(question) {
  const q=question.toLowerCase();
  if(/\b(gaming|game)\s+(creator\w*|platform\w*|creation|communit\w*)\b/.test(q))return 'gaming';
  if(/\bcontent\s+creat\w*\b/.test(q))return 'content';
  if(/\bsocial\s+(platform\w*|network\w*|media|communit\w*)\b/.test(q))return 'social';
  return null;
}
export function discoveryProjects(question,intent) {
  const ranked=retrieve(question).records;
  return projects.filter(p=>p.discovery?.includes(intent)).sort((a,b)=>{
    const index=p=>ranked.includes(p)?ranked.indexOf(p):ranked.length;
    return index(a)-index(b);
  });
}
export function alternativePlatforms(question,records,intent=discoveryIntent(question)) {
  if(!intent||!records.length)return [];
  const related=intent==='content'?['content','gaming','social']:intent==='gaming'?['gaming']:['social','content'];
  const ordered=[...discoveryProjects(question,intent),...related.flatMap(i=>discoveryProjects(question,i))];
  return [...new Set(ordered)].filter(p=>p.id!==records[0].id).slice(0,3);
}

// Compare catalog records as dated evidence; never imply a listing confirms deployment.
export const comparisonIntent=q=>/\b(compare|versus|vs|alternatives|similar|which (?:apps|projects|platforms)|what (?:apps|projects|platforms))\b/i.test(q);
export function comparisonAnswer(records){
 return records.map((p,i)=>p.name+' ['+(i+1)+'] — '+(p.summary||p.description)+'\n'+(p.status||'Guide reference')+' · '+network(p)+'\n'+(p.planned?.length?'Roadmap / limitations: '+p.planned.join(' '):'')).join('\n\n')+'\n\nDirectory snapshot '+snapshot+'. Check original sources for present availability.';
}
