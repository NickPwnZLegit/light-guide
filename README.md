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

The Guide is informational. It does not connect wallets, sign transactions, custody assets, or request private keys or seed phrases. Listings do not imply an audit or endorsement. Verify project domains, contracts, and status through official sources.

## Lightchain AI

Ask the Guide uses the Lightchain Developer API through server-side Vercel functions. API secrets must remain server-side and must never be committed or exposed in browser code.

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
