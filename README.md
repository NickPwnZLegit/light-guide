# Light of Hope Guide

A standalone discovery and education hub for the Lightchain ecosystem and its builders. The goal is to make it easier for people to find projects, understand what they do, and discover the tools and communities being built across Lightchain.

**Live site:** https://light-of-hope-guide.vercel.app  
**Source code:** https://github.com/NickPwnZLegit/light-of-hope-guide

## Version 2: what exists today

The production Guide currently brings together three core experiences:

- **Lightchain ecosystem directory:** a curated discovery area for projects in the Lightchain ecosystem. Directory entries are informational; being listed does not imply an audit, endorsement, or guarantee.
- **Lightchain Mainnet DEX scanner:** reads the Lightchain Mainnet V2 factory and pool data directly from the network (chain ID **9200**). It reports the data it can verify and does not invent liquidity or substitute cross-chain markets when no Lightchain pools are found.
- **Ask the Guide:** an assistant experience powered through the Lightchain Developer API. API calls and credentials are handled server-side; secrets must never be exposed in browser code.

The Guide is intentionally a standalone project. It does not reuse Light of Hope's member systems, wallet, database, or unrelated application backend.

## What we are building toward

The longer-term vision is a shared discovery hub where Lightchain builders and community members can find ecosystem projects in one place.

Planned improvements include:

- Searchable and filterable project listings with clearer project profiles and official links.
- A developer submission and evidence-review workflow for projects seeking inclusion.
- A two-party review process: Guide developer review plus approval from an authorized Lightchain reviewer. No automatic publication.
- Verified project contract and deployment references, with clear separation between project approval and verification of individual token/pool markets.
- Expanded builder resources, integration guides, and ecosystem discovery tools.
- Scanner support for additional verified Lightchain pools as they become available, without mixing in Ethereum, centralized-exchange, or unrelated-chain markets as Lightchain Mainnet data.

These are roadmap goals, not claims that every planned feature is already live.

## Directory governance

- Public directory entries must belong to the Lightchain ecosystem. Projects belonging only to another chain are not eligible.
- Current official Lightchain dApp Hub entries may be identified as hub-sourced entries.
- New projects must provide evidence of Lightchain integration and receive explicit approval from both the Guide developer and an authorized Lightchain reviewer before publication.
- Evidence may include a Lightchain mainnet/testnet contract address, a verifiable Lightchain transaction or deployment, or an official Lightchain ecosystem listing/integration reference.
- Lightchain Mainnet is chain ID **9200**; Lightchain Testnet is chain ID **8200**.
- Official hub presence is a directory-source designation, not a security audit, endorsement, or guarantee.
- Submissions must never publish automatically. A submitted project remains pending until both approvals are recorded.
- A valid-looking address or transaction hash is not proof of Lightchain integration. Reviewers must independently verify the evidence.

## Project submission and review backend

The secure submission/review implementation is being prepared on the draft pull request linked from the repository. It is not yet part of the production deployment.

The planned backend stores submission records and supporting evidence in private Vercel Blob storage. Private evidence downloads require an authenticated reviewer role, and the requested file must belong to the corresponding submission record.

Two independent reviewer roles are designed:

- `developer`: Guide developer review.
- `lightchain`: Lightchain's appointed reviewer.

The Lightchain reviewer role must remain unconfigured until Lightchain designates an authorized reviewer. Do not create or share a Lightchain reviewer token on Lightchain's behalf. Without both distinct reviewer approvals, a project remains pending and must not be published.

### Environment and security notes

Configure secrets only in the intended Vercel project and environment:

- `BLOB_READ_WRITE_TOKEN`: provided by the Vercel Blob store integration.
- `GUIDE_DEVELOPER_REVIEW_TOKEN`: a randomly generated secret of at least 32 characters, shared only with the Guide developer reviewer.
- `LIGHTCHAIN_REVIEW_TOKEN`: leave unset until Lightchain formally appoints its reviewer and an authorization process is agreed.

Reviewer tokens are server-side secrets. Never commit them, put them in client-side variables, paste them into source code, or include them in screenshots. The reviewer portal should accept the token at runtime and must not persist it.

### Current verification limits

The submission backend validates submission fields, supported network IDs, file references, file size/type metadata, and reviewer authorization. It does **not** independently query a Lightchain RPC or explorer to prove that a supplied contract or transaction exists or belongs to the submitting project. That remains a human-review task until a trusted verification source is implemented and tested.

Private Blob access and preview behavior must be tested with non-sensitive sample submissions before real intake is enabled. Any rate limiting provided by platform controls should be configured before opening submissions broadly; application-instance memory is not a reliable distributed rate limiter.

## DEX scanner data boundaries

The scanner must show only pools and assets verified on Lightchain. Generic DEX Screener search results are cross-chain and must not be presented as Lightchain markets. The Lightchain Mainnet scanner reads the configured V2 factory and verifies the network chain ID before presenting pool data. Mainnet is chain ID 9200; testnet is 8200. Do not silently substitute data from other networks.

Project directory approval and pool verification are separate decisions. A project may be approved for the directory without having a verified pool, and a pool must not be shown as a Lightchain market merely because its project appears in the directory.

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

## Program, ownership, and handoff

The Guide is being developed as a standalone, maintainable Lightchain ecosystem resource. Any formal transfer, DAO handoff, maintainer role, license requirement, or program-specific deliverable should be confirmed with Lightchain before it is treated as agreed. The intended direction is to make the project easy for Lightchain to review, maintain, and expand with the wider builder community.
