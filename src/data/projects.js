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
  {...make('gaim-arcade','GAIM Arcade',['gaming','ai','communities'],'AI-powered game creation platform for creating, remixing, and sharing games.','The official hub describes GAIM Arcade as an AI-powered game creation platform with Lightchain AI integration.','https://www.gaimarcade.com/'), discovery:['gaming'],topics:['game creator','game creation','gaming creator','game remixing']},
  make('lightapps','LightApps',['infrastructure','communities'],'Independent discovery hub for apps, tools, infrastructure, and community projects across Lightchain.','LightApps is listed in the official Lightchain dApp Hub as an ecosystem discovery hub.','https://www.lightapps.ai/'),
  make('lightnode','LightNode',['ai','infrastructure'],'Desktop workflow for running a Lightchain AI worker.','The official hub describes LightNode as a desktop tool to install and monitor a Lightchain AI worker.','https://www.lightapps.ai/apps/lightnode'),
  {...make('lighttable','LightTable',['ai','social','communities'],'Community cookbook with LCAI tipping and an AI chef.','The official hub describes LightTable as a community cookbook with LCAI tipping and an AI chef.','https://lighttable.fyi/'),discovery:['social'],topics:['community cookbook','food community']},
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
,

  // Developer-authorized Light of Hope ecosystem test entries.
  // These are not official Lightchain Hub listings or endorsements.
  {
    discovery:['social','content'],aliases:['Light of Hope','LoH Social'],topics:['content creator','social platform','social network','social media','community network','musicians','authors','nonprofit organizations','local businesses','profile creation'],
    id:'light-of-hope-social',networkId:'lightchain',name:'Light of Hope Social Network',categoryIds:['social','communities','impact'],
    summary:'An empathy-first community network focused on connection, giving, and shared hope.',
    description:'Light of Hope is a community initiative built around empathy, mutual support, and practical ways to share hope. This developer-authorized test entry is not an official Lightchain dApp Hub listing. Verify current Lightchain integration and availability before relying on network-specific features.',
    status:'Developer-authorized test entry · not an official Hub listing',available:['Public project information and community features as provided by Light of Hope.'],
    planned:['Lightchain ecosystem integration and public project documentation, subject to development and verification.'],
    website:'https://light-of-hope.net/',listingType:'developer-test',sourceLabel:'Developer-authorized test entry'
  },
  {
    discovery:['gaming','social'],aliases:['PwnZ.live'],topics:['gaming creator','gaming platform','game creator','game development','gaming emulator','gaming code','tournaments','game hosting'],
    id:'pwnz',networkId:'lightchain',name:'PwnZ',categoryIds:['gaming','social','communities'],
    summary:'Gaming and creator community for players, game builders, and tournaments.',
    description:'PwnZ is the gaming and creator community connected to the Light of Hope ecosystem. This developer-authorized test entry is not an official Lightchain Hub listing or endorsement. Verify current Lightchain integration and availability.',
    status:'Developer-authorized test entry · not an official Hub listing',available:['Public gaming-community project information.'],
    planned:['Further Lightchain ecosystem integration and creator features, subject to development and verification.'],
    website:'https://pwnz.live/',listingType:'developer-test',sourceLabel:'Developer-authorized test entry'
  },
  {
    aliases:['Eden Network','Eden RealID'],topics:['identity','governance','profile identity','RealID'],
    id:'edennetwork',networkId:'lightchain',name:'EdenNetwork',categoryIds:['identity','infrastructure','communities'],
    summary:'Identity and governance infrastructure for connected community projects.',
    description:'EdenNetwork is the identity and governance layer being developed alongside the Light of Hope ecosystem. This developer-authorized test entry is not an official Lightchain Hub listing or endorsement. Verify current Lightchain integration and availability.',
    status:'Developer-authorized test entry · not an official Hub listing',available:['Public project and technical information.'],
    planned:['Identity and governance capabilities, subject to development and network verification.'],
    website:'https://edennetwork.live/',listingType:'developer-test',sourceLabel:'Developer-authorized test entry'
  },
  {
    id:'lightvault',networkId:'lightchain',name:'LightVault',categoryIds:['wallets','infrastructure'],
    aliases:['Light Vault'],topics:['wallet balances','token balances','see my tokens','wallet assets','connected wallet','read browser wallet'],
    summary:'Read-only, non-custodial wallet dashboard within the Light of Hope ecosystem.',
    description:'LightVault is the read-only wallet viewer of Light of Hope. Light Guide includes an independent LightVault view using the same public asset catalog. Both read the connected wallet’s public address across supported networks without switching chains. Keys stay in the external wallet. The Guide connection does not create or grant access to any Light of Hope, EdenNetwork or PwnZ account. This developer-authorized entry is not an official Lightchain Hub listing.',
    status:'Developer-authorized entry · production UI confirmed · not a Hub listing',
    deployment:'Light of Hope production UI · read-only; network/token availability varies',
    reviewedAt:'25 Dec 2026',
    available:['Read a browser wallet or pair using WalletConnect when configured. Show native ETH or LCAI across supported chains.','Show USDC and LCAI on Ethereum and separate testnet LCAI, from the same connected public address without switching chains. Open activity in the matching explorer.','Open LightVault inside Light Guide with a Guide-only wallet connection; no Light of Hope, EdenNetwork or PwnZ membership, identity, admin, or creator access is granted.'],
    planned:['HOPE, EDEN and PWNZ contracts remain unverified or undeployed on Lightchain; balances cannot be displayed until approved contracts are registered. Transfers, staking and on-chain donations remain closed. Cross-platform wallet identity/session sharing is not enabled.'],
    website:'https://light-of-hope.net/#/wallet',documentation:'https://light-of-hope.net/#/faq',
    sourceUrl:'https://light-of-hope.net/#/wallet',
    listingType:'developer-test',sourceLabel:'LightVault public asset catalog and production review · 25 Dec 2026'
  },
  {
    id:'loh-pantry',networkId:'lightchain',name:'Light of Hope Pantry',categoryIds:['food','impact','communities'],
    summary:'A community resource network centered on giving, essential needs, and mutual support.',
    description:'Light of Hope Pantry is a community resource initiative for sharing essential goods and support. This developer-authorized test entry is not an official Lightchain Hub listing or endorsement. Verify current Lightchain integration before relying on network-specific features.',
    status:'Developer-authorized test entry · not an official Hub listing',available:['Public project information about community resource sharing.'],
    planned:['Further ecosystem integration and resource-network features, subject to development and verification.'],
    website:'',listingType:'developer-test',sourceLabel:'Developer-authorized test entry'
  },
  {
    id:'loh-library',networkId:'lightchain',name:'Light of Hope Library',categoryIds:['education','communities'],
    summary:'A shared knowledge space for learning resources, guides, and community knowledge.',
    description:'Light of Hope Library is a community knowledge initiative for sharing educational resources and guides. This developer-authorized test entry is not an official Lightchain Hub listing or endorsement. Verify current Lightchain integration before relying on network-specific features.',
    status:'Developer-authorized test entry · not an official Hub listing',available:['Public project information about shared learning and knowledge resources.'],
    planned:['Further ecosystem integration and learning features, subject to development and verification.'],
    website:'',listingType:'developer-test',sourceLabel:'Developer-authorized test entry'
  },
  {
    id:'hope-labs',networkId:'lightchain',name:'Hope Labs',categoryIds:['ai','infrastructure','impact'],
    summary:'Research and safety tooling focused on supportive AI systems and human-centered safeguards.',
    description:'Hope Labs is the research and development initiative associated with Light of Hope. This developer-authorized test entry is not an official Lightchain Hub listing or endorsement. Verify current Lightchain integration before relying on network-specific features.',
    status:'Developer-authorized test entry · not an official Hub listing',available:['Public research and project information.'],
    planned:['Research tooling and ecosystem integration, subject to development and verification.'],
    website:'',listingType:'developer-test',sourceLabel:'Developer-authorized test entry'
  },
];

// Project owners can opt out of the donation simulation independently of listing status.
const donationOptOut = new Set(['node-builder','orcalearn','orcamail','smart-contract-explainer']);
export const donationProjects = projects.filter(p=>!donationOptOut.has(p.id));
export const allowsDonationPreview = id=>donationProjects.some(p=>p.id===id);
