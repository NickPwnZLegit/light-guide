// Lightchain is the primary ecosystem. The three developer-authorized entries are isolated as test fixtures.
export const networks = [
  {
    id:'lightchain',
    name:'Lightchain',
    tagline:'The primary ecosystem directory for approved Lightchain dApps, tools, and infrastructure.',
    description:'The Guide prioritizes Lightchain. Current official Lightchain dApp Hub entries may be listed. New projects require explicit approval from both the Guide developer and Lightchain before publication. Official hub presence is a directory-source status, not a security audit or endorsement.',
    status:'Primary ecosystem',
    approval:'Official Lightchain dApp Hub source',
    website:'https://hub.lightchain.ai/',
    featured:true,
    projectIds:['filament','gaim-arcade','lightapps','lightnode','lighttable','lyricsai','node-builder','orcalearn','orcamail','smart-contract-explainer','lightchain-bridge','lcai-faucet','lightchain-explorer','worker-explorer','lightchain-ide']
  },
  {
    id:'developer-test-fixtures',
    name:'Developer Test Projects',
    tagline:'Three explicitly authorized test entries maintained by the Guide developer.',
    description:'These entries are included by developer authorization solely to test Guide discovery, project profiles, and DApp functionality. They are not represented as Lightchain-approved projects and are not part of the official Lightchain dApp Hub.',
    status:'Developer-authorized test fixtures',
    approval:'Authorized by the Guide developer; not Lightchain approval',
    website:'https://light-of-hope.net',
    featured:false,
    projectIds:['light-of-hope-social','pwnz','eden-network']
  }
];
