# Light of Hope Guide

A standalone discovery and education hub for the Lightchain ecosystem and its builders.

## Directory governance

- Every public project must be part of the Lightchain ecosystem. Projects belonging only to another chain are not eligible.
- Current official Lightchain dApp Hub entries may be listed as hub-sourced entries.
- New projects must provide verifiable evidence of Lightchain integration and receive explicit approval from both the Guide developer and Lightchain before publication.
- Evidence may include a Lightchain mainnet/testnet contract address, a verifiable Lightchain transaction or deployment, or an official Lightchain ecosystem listing/integration reference.
- Lightchain mainnet is chain ID 9200; testnet is chain ID 8200.
- Official hub presence is a directory-source designation, not a security audit, endorsement, or guarantee.
- Submissions must never publish automatically. A submitted project remains pending until both approvals are recorded.
- The developer submission workflow is currently a prototype; persistent intake, secure asset storage, identity/authorization, and reviewer actions require a configured backend.

## DEX Scanner

The scanner must show only pools and assets verified on Lightchain. Generic DEX Screener search results are cross-chain and must not be presented as Lightchain markets. The official Lightchain DEX source publishes its V2 factory/router configuration; the next implementation should read verified Lightchain pool contracts directly or use a trusted Lightchain-only indexer. Mainnet chain ID is 9200 and testnet is 8200. Do not silently substitute data from other networks.

## Safety and privacy

The Guide is informational. Optional admin sign-in uses a wallet message. The Guide never requests transactions, custody, private keys or seed phrases. Listings do not imply an audit or endorsement. Verify project domains, contracts, and status through official sources.

## Lightchain AI

Ask the Guide uses the Lightchain Developer API through server-side Vercel functions. API secrets must remain server-side and must never be committed or exposed in browser code.

### Admin AI configuration

- Set server-only GUIDE_AI_WALLETS to a JSON object mapping stable, unique person IDs to arrays of approved public EOA addresses. Group all of one person's wallets under one ID. An empty object locks everyone out. Remove an address to revoke access. Submission reviewer credentials grant no AI privileges.
- Set GUIDE_AI_ORIGIN to the exact HTTPS origin without trailing slash for a custom domain. Otherwise use the deployment URL from VERCEL_URL. Signatures expire after five minutes and sessions after fifteen. Keep LIGHTCHAIN_API_KEY and the private BLOB_READ_WRITE_TOKEN server-side. Changing the Blob credential invalidates sessions and changes quota IDs.
- Enable QR or mobile pairing with VITE_REOWN_PROJECT_ID for the Guide origin. Browser wallets work independently. Connect first to copy the public address. Only approved addresses can proceed to personal_sign. Balance reads use the Mainnet RPC (9200) and never pay for inference.
- Five submitted AI questions per person per UTC day. Reservations include unsupported questions and downstream failures. Directory searches remain free. Private Blob stores single-use nonce records plus daily pseudonymous counts and aggregate Guide topic frequencies. Review retention of guide-ai/nonces and guide-ai/days periodically. No raw questions or answers are saved by this feature. The inference provider receives supported questions. Admin suggestions rank existing records only.
- Run node --test and npm run build. Check signed access on a protected deployment with an approved test wallet before release.

## Development

Requires Node.js 20+.

```bash
npm install
npm run dev
npm run build
npm run preview
```

## Program and ownership

Confirm applicable Lightchain hackathon/program requirements for repository ownership, licensing, and transfer before treating the repository as a final submission.


### Ask the Devs

Each listed project has a public discussion. Set GUIDE_DEFAULT_DEV to the current developer's public wallet address. GUIDE_PROJECT_DEVS optionally maps individual project IDs to replacement developer addresses (JSON object). A project assignment replaces the default for that project. A reply is a free, time-limited wallet signature over the exact answer, project, question ID and Guide origin. It grants no AI privileges. Use the deployment URL or set GUIDE_AI_ORIGIN to the exact public origin.

New submissions default to paused. Keep GUIDE_QUESTIONS_ENABLED and GUIDE_QUESTION_TREASURY unset until a dedicated treasury is confirmed. Both an explicit true flag and a valid Mainnet recipient are required. The fee is 0.0001 native LCAI plus network gas. The payment includes a salted question reference. Only a confirmed receipt matching the wallet, project, content, recipient and fee can publish. Pending submissions use browser local storage to retry confirmation without resending funds. Test with a mock provider before enabling real transfers.

Discussion data uses private Blob storage under guide-questions/v1/. Public views omit transaction hashes. Questions and replies are public and blockchain payments are traceable. AI retrieval can include up to three dated developer response excerpts for matched projects. Community questions are excluded from model evidence. This does not retrain the model.
