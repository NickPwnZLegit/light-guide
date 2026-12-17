# Light of Hope Guide

A standalone, Lightchain-first discovery and education hub intended to support the Lightchain ecosystem and its builders.

## Directory governance

- Lightchain is the primary ecosystem.
- Public Lightchain project listings are limited to entries present in the official Lightchain dApp Hub (https://hub.lightchain.ai/) or projects with explicit Lightchain approval confirmed.
- Official hub presence is a directory-source designation, not a security audit, endorsement, or guarantee.
- Three isolated developer-authorized test fixtures are included for functionality testing only: Light of Hope, PwnZ, and EdenNetwork. They are not represented as Lightchain-approved or official hub projects.
- All other submissions require Lightchain approval before publication.
- Submissions in this prototype only generate a copyable draft. They are not stored, transmitted, approved, or published.

## DEX Scanner

The scanner is intentionally paused until a reliable Lightchain-compatible market-data source and chain identifier are confirmed. The previous generic DEX Screener endpoint returned cross-chain results; those must never be presented as Lightchain markets. Cronos and other non-Lightchain projects and market results are excluded.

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
