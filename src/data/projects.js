// Public directory entries must be part of the Lightchain ecosystem.
// Seeded entries are sourced from the official Lightchain dApp Hub.
const hub = 'https://hub.lightchain.ai/';
const make = (id,name,categoryIds,summary,description,website,status='Listed in official Lightchain dApp Hub',documentation='') => ({
  id, networkId:'lightchain', name, categoryIds, summary, description, status,
  available:['Listed in the official Lightchain dApp Hub at the time this directory snapshot was prepared.'],
  planned:['Consult the official project destination for current features and availability.'],
  website, documentation, listingType:'lightchain-hub', sourceLabel:'Official Lightchain dApp Hub', sourceUrl:hub
});
export const projects = [
  make('filament','Filament',['dex','wallets','infrastructure'],'Non-custodial DEX and memecoin launchpad on Lightchain AI.','The official hub describes Filament as a non-custodial DEX and memecoin launchpad. Verify contracts, liquidity, and risk details independently.','https://filament.exchange/'),
  make('gaim-arcade','GAIM Arcade',['gaming','ai','communities'],'AI-powered game creation platform for creating, remixing, and sharing games.','The official hub describes GAIM Arcade as an AI-powered game creation platform with Lightchain AI integration.','https://www.gaimarcade.com/'),
  make('lightapps','LightApps',['infrastructure','communities'],'Independent discovery hub for apps, tools, infrastructure, and community projects across Lightchain.','LightApps is listed in the official Lightchain dApp Hub as an ecosystem discovery hub.','https://www.lightapps.ai/'),
  make('lightnode','LightNode',['ai','infrastructure'],'Desktop workflow for running a Lightchain AI worker.','The official hub describes LightNode as a desktop tool to install and monitor a Lightchain AI worker.','https://www.lightapps.ai/apps/lightnode'),
  make('lighttable','LightTable',['ai','social','communities'],'Community cookbook with LCAI tipping and an AI chef.','The official hub describes LightTable as a community cookbook with LCAI tipping and an AI chef.','https://lighttable.fyi/'),
  make('lyricsai','LyricsAI',['ai'],'AI-powered lyrics and music generation on Lightchain.','The official hub describes LyricsAI as an AI lyrics and music generator.','https://frankenlyricsai.com/'),
  make('node-builder','Node Builder',['ai','infrastructure','education'],'Guided setup wizard for Lightchain AI worker nodes.','The official hub describes Node Builder as a guided worker-node setup tool.','https://orcanode.win/'),
  make('orcalearn','OrcaLearn',['education','ai'],'AI-powered homeschool platform with lesson planning and progress tracking.','The official hub describes OrcaLearn as an AI homeschool platform with lesson planning and progress tracking.','https://orcalearn.ai/'),
  make('orcamail','OrcaMail',['social','identity','infrastructure'],'Wallet-to-wallet encrypted messaging on Lightchain.','The official hub describes OrcaMail as encrypted wallet-to-wallet messaging.','https://www.lightapps.ai/apps/orcamail'),
  make('smart-contract-explainer','Smart Contract Explainer',['ai','education','infrastructure'],'Plain-language explanations of smart contracts from their addresses.','The official hub describes this tool as an AI-powered smart contract explainer.','https://www.lightapps.ai/apps/smart-contract-explainer'),
  make('lightchain-bridge','Lightchain Bridge',['bridges','infrastructure','wallets'],'Official bridge for moving LCAI between Ethereum and Lightchain Mainnet.','Official Lightchain bridge for supported cross-chain transfers.','https://bridge.lightchain.ai/','Official Lightchain tool'),
  make('lcai-faucet','LCAI Faucet',['wallets','infrastructure','education'],'Official faucet for testnet LCAI used in development and testing.','Official Lightchain faucet for testnet development tokens.','https://lightfaucet.ai/','Official Lightchain tool'),
  make('lightchain-explorer','Lightchain Explorer',['analytics','infrastructure'],'Official explorer for blocks, transactions, contracts, wallets, and network activity.','Official Lightchain block explorer.','https://mainnet.lightscan.app/','Official Lightchain tool'),
  make('worker-explorer','Worker Explorer',['ai','analytics','infrastructure'],'Explore Lightchain AI workers, stakes, supported models, and node details.','Official Lightchain worker explorer.','https://workers.lightchain.ai/','Official Lightchain tool'),
  make('lightchain-ide','Lightchain IDE',['education','infrastructure'],'Browser-based workspace to write, compile, test, and deploy Lightchain smart contracts.','Official Lightchain browser-based IDE.','https://deploy.lightchain.ai/','Official Lightchain tool')
];
