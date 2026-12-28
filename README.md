# Light Guide

A discovery and education tool for Lightchain. The free directory connects questions to dated sources. Approved wallets can use Lightchain Intelligence for text explanations grounded in those records.

[Demo and reviewer guide](docs/BUILD-WITH-LIGHTCHAIN.md) · [MIT license](LICENSE) · [Contributing](CONTRIBUTING.md)

## Fresh installation

Use Node.js 24 and npm. For the release candidate run the following commands.

```bash
git clone https://github.com/NickPwnZLegit/light-guide.git
cd light-guide
npm ci
npm test
npm run build
npm run dev
```

Open the URL printed by Vite. Browse the directory and example questions locally. Interactive free questions require a verified wallet and the server API. Vite serves the browser app only. Server APIs such as the scanner, AI, discussion, review and balance endpoints require a Vercel deployment or Vercel development server.

## Private project review

Keep PROJECT_SUBMISSIONS_ENABLED unset until private Blob storage and reviewer access have been checked. Intake and uploads require the true flag. Configure separate random server secrets of at least 32 characters for GUIDE_DEVELOPER_REVIEW_TOKEN and LIGHTCHAIN_REVIEW_TOKEN. Leave the second unset until Lightchain designates a reviewer. Each role can record one immutable decision. Verify integration evidence manually before approval. Publication is a separate directory change.

## Directory governance

- Every public project must be part of the Lightchain ecosystem. Projects belonging only to another chain are not eligible.
- Current official Lightchain dApp Hub entries may be listed as hub-sourced entries.
- New projects must provide verifiable evidence of Lightchain integration and receive explicit approval from both the Guide developer and Lightchain before publication.
- Evidence may include a Lightchain mainnet/testnet contract address, a verifiable Lightchain transaction or deployment, or an official Lightchain ecosystem listing/integration reference.
- Lightchain mainnet is chain ID 9200; testnet is chain ID 8200.
- Official hub presence is a directory-source designation, not a security audit, endorsement, or guarantee.
- Submissions must never publish automatically. A submitted project remains pending until both approvals are recorded.
- Public intake is paused in the release candidate.

## DEX Scanner

The scanner must show only pools and assets verified on Lightchain. Generic DEX Screener search results are cross-chain and must not be presented as Lightchain markets. The official Lightchain DEX source publishes its V2 factory/router configuration; the scanner reads pool contracts directly through Mainnet RPC. Mainnet chain ID is 9200 and testnet is 8200. Do not silently substitute data from other networks.

## Safety and privacy

The Guide is informational. Guests can browse projects and public discussion; free questions require wallet verification. Admin sign-in uses a separate wallet message. Question payments are disabled in this preview. The Guide never asks for private keys or recovery phrases. Listings do not imply an audit or endorsement. Verify project domains, contracts, and status through official sources.

## Lightchain AI

Ask the Guide uses the Lightchain Developer API through server-side Vercel functions. API secrets must remain server-side and must never be committed or exposed in browser code.

### V9 reviewer access

Open the [review guide](docs/V9-LUNAR-REVIEW.md) and use the protected preview in a wallet browser. Open `#chatbot` for model answers. Any visitor with preview access and a verified wallet may ask one sponsored question per UTC day while sponsorship is enabled. Five calls are shared across all wallets each day. No administrator role or user payment is required. Check the provider job ID below the answer and download the inference record. Sponsored answers are public for 24 hours.

The separate `#guide` directory allows five free questions per wallet per UTC day. New free questions and answers remain public permanently.

Light Finance is a simulation. Payments, staking and trading are not active. The program covers repository transfer to the DAO only. Approval and operation of financial services require a separate agreement with the Lightchain team.

### Admin AI configuration

- Set server-only GUIDE_AI_WALLETS to a JSON object mapping stable, unique person IDs to arrays of approved public EOA addresses. Group all of one person's wallets under one ID. An empty object disables admin sign-in. Remove an address to revoke access. Submission reviewer credentials grant no AI privileges.
- Set GUIDE_AI_ORIGIN to the exact HTTPS origin without trailing slash for a custom domain. Otherwise Production uses https://light-guide-lcai.vercel.app, accepts the previous https://light-of-hope-guide.vercel.app origin for compatibility, and previews use VERCEL_URL. Challenges expire after five minutes, admin sessions after fifteen minutes, and free-access sessions after 24 hours. Keep LIGHTCHAIN_API_KEY and the private BLOB_READ_WRITE_TOKEN server-side. Changing the Blob credential invalidates sessions and changes quota IDs.
- Enable QR or mobile pairing with VITE_REOWN_PROJECT_ID for the Guide origin. Browser wallets work independently. Connect first to copy the public address. Only approved addresses can sign in as admins; any connected EOA can sign a separate free-access message. Balance reads use the Mainnet RPC (9200) and never pay for inference.
- Five submitted AI questions per person per UTC day. Reservations include unsupported questions and downstream failures. Directory searches remain free. Private Blob stores single-use nonce records plus daily pseudonymous counts and aggregate Guide topic frequencies. Review retention of guide-ai/nonces and guide-ai/days periodically. No raw questions or answers are saved by this feature. The inference provider receives supported questions. Admin suggestions rank existing records only.
- Run node --test and npm run build. Check signed access on a protected deployment with an approved test wallet before release.


## License and ownership

MIT. Nick Peffley is the proposed maintainer. Coordinate any repository transfer with the Lightchain DAO separately.

### Ask the Devs

Each listed project has a public discussion. Set GUIDE_DEFAULT_DEV to the current developer's public wallet address. GUIDE_PROJECT_DEVS optionally maps individual project IDs to replacement developer addresses (JSON object). A project assignment replaces the default for that project. A reply is a free, time-limited wallet signature over the exact answer, project, question ID and Guide origin. It grants no AI privileges. Use the configured Guide origin or set GUIDE_AI_ORIGIN to the exact public origin.

New submissions default to paused. Keep GUIDE_QUESTIONS_ENABLED and GUIDE_QUESTION_TREASURY unset until a dedicated treasury is confirmed. Both an explicit true flag and a valid Mainnet recipient are required. The fee is 0.0001 native LCAI plus network gas. The payment includes a salted question reference. Only a confirmed receipt matching the wallet, project, content, recipient and fee can publish. Pending submissions use browser local storage to retry confirmation without resending funds. Test with a mock provider before enabling real transfers.

Discussion data uses private Blob storage under guide-questions/v1/. Public views omit transaction hashes. Questions and replies are public and blockchain payments are traceable. Both free and advanced Guide retrieval search all populated, listed project knowledge for global questions and return up to three relevant dated contributor excerpts. Explicit project context restricts retrieval to that project. Community questions are excluded from model evidence. This does not retrain the model.


## Guide wallet profile

Use the header wallet to connect across Guide pages. The browser remembers the connection type and a device-local nickname per address. Restoration checks the provider for an existing account without requesting new permission. AI sessions remain in memory only. Disconnect clears the active session. Changing accounts requires reconnecting. Switching chains retains the wallet connection.

LightVault listing parity includes ETH, USDC and planned Lightchain HOPE, EDEN and PWNZ. The Guide also shows native and Ethereum LCAI separately. The token list is a snapshot. Eden RealID linking is deferred until after submission. That integration should verify both the signed-in Eden identity and control of the linked wallet with user consent, then read the user's LightVault listings. Never infer identity from the local nickname.

## Wallet achievements

Open Wallet → Achievements and enable badge sync. A free wallet signature creates a separate achievement session, or an active Guide admin session can be used. No AI or payment permission is granted by the badge signature. Enable it again after a reload to retrieve saved progress. Directory browsing remains public. Interactive free questions require a connected wallet and a separate signature or existing authorized session. Neither the signature nor free directory retrieval spends LCAI.

Qualifying Directory and AI questions use the same progress counter. The server scores supported questions against matched records. It stores daily keyed fingerprints for duplicate detection and aggregate category and streak counts in private Blob storage. The original question is processed for matching and excluded from achievement storage. Each distinct normalized question per project counts once per UTC day, up to 100. Public developer questions can include a snapshot of up to three awards when sync is enabled. No historical chat reconstruction is attempted.

Five questions complete a day. Seven consecutive completed days earn Weekly Streak. Missing a day resets the active streak but keeps earned awards. The primary record's categories each receive a point, with levels at 5, 10 and 25. Awards are informational and confer no privileges or financial benefits.

Verified Guide admins may publish free public questions during the treasury pause. Sign in from Ask the Devs or use an existing admin session. A badge-only signature never grants admin privileges. Free questions enter the developer inbox without generating rewards or consuming AI quota.


## V4 Knowledge Engine
See [V4 release notes and Lunar handover checkpoint](docs/V4-RELEASE.md). The public directory now retrieves relevant signed developer answers and currently enabled administrator knowledge without calling the paid AI service. Admins can contribute, correct or disable project knowledge in the Teach Intelligence panel.
