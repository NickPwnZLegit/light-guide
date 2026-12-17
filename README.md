# Light of Hope Guide

A standalone, multi-network discovery and education hub. Light of Hope is one featured demonstration, not the owner of the Guide.

## Prototype features

- Category-first discovery across gaming, social, food, wallets, DEXs, lending, staking, bridges, NFTs, analytics, education, AI, identity, infrastructure, and social impact.
- Curated public project profiles and network directories, including a starter Cronos ecosystem directory.
- DEX Scanner powered by the public DEX Screener search API. Search results are informational; the Guide does not connect wallets or execute trades.
- Project submission preparation form. In this prototype it creates a copyable draft only; it does not yet persist, transmit, or publish submissions.
- Ask the Guide powered by the Lightchain Mainnet Developer API.
- Responsive dark cosmic interface.

## Run locally

Requires Node.js 20+.

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Privacy and security boundary

This is an informational directory. It has no member accounts, private user records, wallet credentials, production community database connections, or ability to custody or move user assets. The DEX scanner reads public market data only. Never request a seed phrase, private key, or wallet authorization.

## Listings and review

Directory entries are curated public information and may be incomplete or outdated. A network or publisher listing is not an endorsement, audit, or guarantee of safety. Before labeling an entry verified, reviewers must validate official domains, chain IDs, contract addresses, project status, and source provenance. Publisher submissions are not automatically published.

## DEX Scanner

The server route `/api/dex/search` proxies public DEX Screener pair-search results, limits the result count, returns only selected public market fields, and applies short cache headers. It does not sign transactions, connect wallets, or provide investment advice. Data may be incomplete or manipulated.

## Publisher workflow status

The current submission form validates the information and prepares a copyable submission draft. Persistent submission storage, publisher accounts, reviewer authentication, moderation actions, and publication workflow are future work. Do not describe the current form as a live submission service.

## Lightchain AI

Ask the Guide uses the Lightchain Developer API from server-side Vercel functions. The secret is stored in Vercel Preview environment variables and must never be committed or exposed in browser code.

## Program and ownership

Confirm applicable Lightchain program requirements for repository ownership, licensing, and transfer before treating this repository as a final submission.
