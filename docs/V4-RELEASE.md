# Lightchain Intelligence V4 — prototype release notes and Lunar handover checkpoint

This is a prototype intended for Lunar to inherit. It is not an official Lightchain service or a request for partnership. No official authorization, transfer or financial activation is implied.

## Public vs restricted
- Public: directory, learning paths, public Q&A, read-only scanner. Connected wallets: configured balance reads and free contextual answers after a separate wallet signature (no payment or admin permissions); optional signed achievement tracking.
- Approved prototype administrator (Nick only until further authorization): advanced provider chat, free developer-question posting for testing, Teach Intelligence and knowledge editing. The server checks the wallet allowlist and signed session. Provider calls also need an API key and daily quota.
- Assigned project developer: signed, free public answers. Do not enable a project assignment until verified.
- Disabled pending explicit approval: paid questions, financial rewards/treasury distribution, public project intake and Lightchain reviewer access. Rewards are simulations only. Do not enable payments or spend funds to test.

## Knowledge Engine V1
Open a project, connect the approved wallet and sign in as admin. In Ask the Devs, reply directly with the learning checkbox enabled, or use Manage Intelligence knowledge to record an independent topic and public answer. Save an edit (or disable the answer) to retain the revision privately. Later questions use current enabled administrator notes and signed developer replies. Public lookup uses the existing questions endpoint and does not call paid inference. Advanced chat retrieves the same relevant sources. Attribution is by role, project and date; contributor statements are not verified on-chain facts. The free answer includes excerpts, and multiple reports are shown separately; the advanced prompt asks the model to flag disagreements. Automated semantic conflict detection is not implemented. Retrieval uses bounded keyword matching within up to three relevant directory projects, not training or embeddings. Historic admin revisions and private submission files are never fed to the model. Only publish information intended for public use. Use sample non-sensitive text during preview testing.

## PR2 / PR3
- Scanner checks chain 9200 and reads the configured factory and pair reserves; test for wrong-chain rejection and an empty factory. No trade execution.
- Private submission storage and attached evidence downloads are implemented. Developer and Lightchain reviewer roles have distinct credentials and immutable decisions; two approvals are required before approval status. Both approvals never automatically publish a directory entry.
- Submission chain IDs and address/hash formats are validated; independent on-chain contract/transaction verification is manual and must precede approval. Keep intake disabled until a private Blob test and reviewer permission check pass.
- Configuration: private BLOB_READ_WRITE_TOKEN; GUIDE_AI_ORIGIN exact public origin (production defaults to the stable Guide domain); GUIDE_AI_WALLETS containing only Nick's approved wallet(s) for now; GUIDE_DEFAULT_DEV and GUIDE_PROJECT_DEVS as applicable; GUIDE_DEVELOPER_REVIEW_TOKEN separately provisioned. Leave LIGHTCHAIN_REVIEW_TOKEN unset until appointed by Lightchain. Never share secrets in documentation or chat.

## Verification / handover gates
- Run npm ci, npm test, npm run build and validate the Vercel preview for the exact commit.
- Sign out: guests can browse, but free questions require wallet connection and verification; admin APIs deny unauthenticated callers. Test free questions, wallet balances and badges with an ordinary connected wallet. Verify balances against their networks.
- Sign in as Nick: publish a harmless test answer, ask a related question in both modes, revise/disable it, verify the new public answer and source labels. Test assigned developer replies with a verified test wallet. No real funds.
- Test private upload/reviewer role separation using non-sensitive fixtures in a controlled environment; verify wrong-role and unattached-file rejection. Keep public intake gated.
- Eden RealID sign-in and user-specific LightVault listing synchronization require the Eden identity provider and authorized API integration; current wallet panel uses a fixed LightVault-style listing snapshot, not linked identity. Never infer identity from nickname or wallet alone.
- Official inference/job proof, live payment/treasury activation, future governance and ownership transfer require approved credentials, provider evidence and Lunar authorization. A real job ID and public proof must be captured before describing live inference as verified.
- Only merge after acceptance checks and environment configuration. This document is a checkpoint, not certification that live preview or production checks passed.

### Q&A usability update
Public discussions can be searched by question or answer and filtered by answer status. The question composer is separate from the discussion. Assigned developers and verified administrators can answer an unanswered thread directly, with an explicit "Let Intelligence learn from this answer" checkbox in the reply form. A developer's signature binds the selection and an administrator's authenticated session authorizes the administrator reply. The same stored reply is used by the public thread and (if enabled) retrieval, without duplicate knowledge writes. New reply forms default to unchecked; existing historical signed replies remain eligible. Unchecked replies are public discussion only. Independent administrator knowledge and revision history remain available from the collapsed Manage Intelligence knowledge panel. Search is client-side over the returned project discussion.
