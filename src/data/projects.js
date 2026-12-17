// Curated entries from the official Lightchain dApp Hub, plus three isolated developer-authorized test fixtures.
// Hub inclusion is a directory-source status, not a security audit or guarantee.
const hub = 'https://hub.lightchain.ai/';
const official = (id,name,categoryIds,summary,description,status='Listed in official Lightchain dApp Hub') => ({
  id, networkId:'lightchain', name, categoryIds, summary, description, status,
  available:['Listed in the official Lightchain dApp Hub at the time this directory snapshot was prepared.'],
  planned:['Consult the official project destination for current features and availability.'],
  website:hub, documentation:'', listingType:'lightchain-hub', sourceLabel:'Official Lightchain dApp Hub', sourceUrl:hub
});

export const projects = [
  official('filament','Filament',['dex','wallets','infrastructure'],'Non-custodial DEX and memecoin launchpad on Lightchain AI.','The official hub describes Filament as a non-custodial DEX and memecoin launchpad using bonding-curve fair launches, with coins auto-listing on Filament and liquidity burned. Verify contracts, liquidity, and risk details independently.'),
  official('gaim-arcade','GAIM Arcade',['gaming','ai','communities'],'AI-powered game creation platform for creating, remixing, and sharing games.','The official hub describes GAIM Arcade as an AI-powered game creation platform with Lightchain AI integration.'),
  official('lightapps','LightApps',['infrastructure','communities'],'Independent discovery hub for apps, tools, infrastructure, and community projects across Lightchain.','LightApps is listed in the official Lightchain dApp Hub as an ecosystem discovery hub.'),
  official('lightnode','LightNode',['ai','infrastructure'],'Desktop workflow for running a Lightchain AI worker.','The official hub describes LightNode as a desktop tool to install and monitor a Lightchain AI worker.'),
  official('lighttable','LightTable',['ai','social','communities'],'Community cookbook with LCAI tipping and an AI chef.','The official hub describes LightTable as a community cookbook where users can post recipes, tip cooks in LCAI, and ask an on-chain AIVM chef to adapt recipes.'),
  official('lyricsai','LyricsAI',['ai'],'AI-powered lyrics and music generation on Lightchain.','The official hub describes LyricsAI as an AI lyrics and music generator with LCAI payment for full-song generation and download.'),
  official('node-builder','Node Builder',['ai','infrastructure','education'],'Guided setup wizard for Lightchain AI worker nodes.','The official hub describes Node Builder as a guided worker-node setup tool with copy-ready commands and an AI assistant.'),
  official('orcalearn','OrcaLearn',['education','ai'],'AI-powered homeschool platform with lesson planning and progress tracking.','The official hub describes OrcaLearn as an AI homeschool platform using AIVM to generate lesson plans, track progress, and provide math quizzes.'),
  official('orcamail','OrcaMail',['social','identity','infrastructure'],'Wallet-to-wallet encrypted messaging on Lightchain.','The official hub describes OrcaMail as encrypted wallet-to-wallet messaging with spam filtering.'),
  official('smart-contract-explainer','Smart Contract Explainer',['ai','education','infrastructure'],'Plain-language explanations of smart contracts from their addresses.','The official hub describes this tool as an AI-powered smart contract explainer with automatic chain detection.'),
  official('lightchain-bridge','Lightchain Bridge',['bridges','infrastructure','wallets'],'Official bridge for moving LCAI between Ethereum and Lightchain Mainnet.','The official hub describes Lightchain Bridge as a Hyperlane-powered bridge with chain-aware token routes and transaction review.','Official Lightchain tool'),
  official('lcai-faucet','LCAI Faucet',['wallets','infrastructure','education'],'Official faucet for testnet LCAI used in development and testing.','The official hub describes the faucet as a way to claim testnet LCAI for deployments, swaps, and contract testing.','Official Lightchain tool'),
  official('lightchain-explorer','Lightchain Explorer',['analytics','infrastructure'],'Official explorer for blocks, transactions, contracts, wallets, and network activity.','The official hub describes Lightchain Explorer as a customized Blockscout explorer.','Official Lightchain tool'),
  official('worker-explorer','Worker Explorer',['ai','analytics','infrastructure'],'Explore Lightchain AI workers, stakes, supported models, and node details.','The official hub describes Worker Explorer as a directory of workers powering decentralized AI on Lightchain.','Official Lightchain tool'),
  official('lightchain-ide','Lightchain IDE',['education','infrastructure'],'Browser-based workspace to write, compile, test, and deploy Lightchain smart contracts.','The official hub describes Lightchain IDE as a Remix-adapted browser workspace for Lightchain builders.','Official Lightchain tool'),
  {
    id:'light-of-hope-social',networkId:'developer-test-fixtures',name:'Light of Hope Social Network',categoryIds:['social','communities','impact'],
    summary:'An empathy-first social community centered on hope, empathy, and mutual support.',
    description:'Developer-authorized test fixture used to exercise Guide project discovery and profile features. It is not listed as a Lightchain-approved project.',
    status:'Developer-authorized test project',
    available:['Public project website and community mission information.'],planned:['Further social-network features and community experiences.'],
    website:'https://light-of-hope.net',documentation:'',listingType:'developer-test',sourceLabel:'Guide developer authorization',sourceUrl:''
  },
  {
    id:'pwnz',networkId:'developer-test-fixtures',name:'PwnZ',categoryIds:['gaming','communities'],
    summary:'Gaming and social community for players, creators, and gaming experiences.',
    description:'Developer-authorized test fixture used to exercise Guide gaming and project-profile features. It is not listed as a Lightchain-approved project.',
    status:'Developer-authorized test project',
    available:['Public project website and development information.'],planned:['Expanded gaming and creator experiences.'],
    website:'https://pwnz.live',documentation:'',listingType:'developer-test',sourceLabel:'Guide developer authorization',sourceUrl:''
  },
  {
    id:'eden-network',networkId:'developer-test-fixtures',name:'EdenNetwork',categoryIds:['identity','infrastructure','communities'],
    summary:'Identity, governance, and ecosystem infrastructure research.',
    description:'Developer-authorized test fixture used to exercise Guide identity and project-profile features. It is not listed as a Lightchain-approved project.',
    status:'Developer-authorized test project',
    available:['Public project information and design direction.'],planned:['Privacy-preserving membership and identity capabilities.','Ecosystem governance features.'],
    website:'https://edennetwork.live',documentation:'',listingType:'developer-test',sourceLabel:'Guide developer authorization',sourceUrl:''
  }
];
