# Light Guide V9 | Lunar review

## December 29, 2026 — Directory update

Nick, the Light Guide maintainer, reports that developer Keiko requested removal of their projects from Light Guide. The Guide removed Node Builder, OrcaLearn, OrcaMail and Smart Contract Explainer from discovery, project pages, developer Q&A, recommendations and project-specific Intelligence sources. This supersedes the earlier donation-only change in PR #17.

The change is limited to Light Guide. It does not change the official Lightchain Hub or the underlying applications. Existing user records and earned XP are preserved.

## Review setup

Use the PR preview’s exact deployment hostname in a wallet browser. Preview protection may require Vercel access. Production activation is separate.

## Review the experience

1. Open #guide for free questions and #chatbot for sponsored AI. Guests can read #answers and #chatbot-answers. Check all three counters after verifying a wallet. Asking requires a connected wallet and a signed sign-in message. No user transaction is requested.
2. Choose a directory question or select the sponsored option first. Each verified address has five free directory requests and one optional sponsored request per UTC day. All public chat entry points share five sponsored calls total. A wallet is not proof of a unique person.
3. For a sponsored test, ask “How does a bonding curve work on Filament Forge?” Look for the job ID below the answer. Open Mainnet inference and download the record before leaving the page. A directory result, transaction hash or missing job ID cannot satisfy the live call check. Verify the ID, cited records and answer together. An unsupported question without a model call does not consume sponsorship. Admin model tests are separately authorized and excluded from public chat.
4. Check #forge for token-specific evidence. Creator metadata and opted-in replies are claims. Compare similar symbols by contract. #arena exports a standalone HTML launchpad and hands off a draft to #submit-project. Intake remains paused pending reviewer setup.
5. Light Finance is simulation only. Payments, staking and trading are not active. The program covers repository transfer to the DAO only. Approval and operation of financial services require a separate agreement with the Lightchain team.

## Limits and data handling

The server checks served candidate models against Mainnet AIConfig fees and selects the lowest eligible quote up to 0.02 LCAI. Five calls at that quoted ceiling total 0.10 LCAI. This is a preflight check, not an on-chain price lock. A timeout after reservation counts to avoid double spending. Keep provider spend limits in place. The server never requests payment from a visitor.

Allowances reset at 00:00 UTC. New free Q&A stays public permanently after explicit notice. Sponsored history filters each answer exactly 24 hours after publication. The daily 00:05 UTC cleanup removes expired sponsored blobs and old usage files, so physical deletion may lag expiry by up to a day after successful runs. Older mixed archives stay private under their original notice. Cleanup preserves legacy free records and only deletes identifiable expired sponsored records. Verify successful runs and storage deletion after deployment. This cannot delete independent provider logs, downloaded receipts or blockchain records. Existing badges and separate project Q&A remain.

Each completed sponsored answer contributes fixed topic and cited source counts, or an unknown count. The Guide can reorder secondary matches among current sources without changing the primary match or overriding project scope. No transcript enters this index. Model weights do not change.

## Activation

Use server-only LIGHTCHAIN_API_KEY, BLOB_READ_WRITE_TOKEN, GUIDE_AI_CONFIG and GUIDE_SPONSOR_ENABLED=true for sponsored mode. Set CRON_SECRET for the production cleanup route. Preview and production using the same store share counters and daily history. Verify real job proof before releasing. Disable sponsorship by removing the flag and redeploying.

[Mainnet contracts](https://docs.lightchain.ai/docs/getting-started/mainnet/contracts) · [Model fees](https://docs.lightchain.ai/docs/worker-and-model/run-a-worker/mainnet)

## Check an answer against its source

Try “What is the Testnet chain ID?” and “What does the whitepaper say about token utility?” Expand the reference and compare the summary to the linked document. The first index covers selected Lightchain network facts, developer API methods and whitepaper sections. The index is curated and must be refreshed when documentation changes. The directory currently contains one ecosystem.

For project questions the Guide ranks catalog records locally, then checks up to four listed pages from the best matching projects. It sends no user question to those sites. Only bounded public HTML or text responses are read. Redirects, arbitrary URLs and non-public IP addresses are refused. Set GUIDE_BLOCKED_HOSTS to a comma-separated list to suspend website lookups for a suspect domain and its subdomains. This is not a scam guarantee. Project excerpts are unverified, and a keyword match does not establish the truth of a claim.
