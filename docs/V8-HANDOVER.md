# V8 • Light Guide and Light Finance

The public release is read-only for funds. Free questions require wallet verification. Only authorized administrators can use sponsored inference. The existing paid Q&A endpoints are locked at the HTTP boundary even if legacy treasury settings are present. There is no public unlock flag.

## Test harness
Install solc 0.8.30 and ganache 7.9.2 in an isolated temporary npm directory. Run NODE_PATH=/path/to/temporary/node_modules node scripts/lab.mjs from the repository after npm ci. The harness creates a fresh local chain (31337) and uses ephemeral test accounts. No remote chain or secret is needed. npm test covers browser calculations, billing locks and recipient checks.

The contract constructor, wallet adapter and receipt settlement reject Mainnet. Billing uses configured prices, scoped invoices, wallet confirmation, finalized event verification, and create-only receipt storage. This harness is separate from production AI and does not deliver paid services. Treat it as unaudited test code. The example quest sponsor manually selects recipients. Wallet uniqueness does not prevent multiple wallets per person. The fifth reserve is held, never burned. Locks return principal only.

## Before any activation
Lightchain must assume operational control, confirm contracts, chain, approved terms, fee destinations, verification policy, refund handling, abuse controls and independent review. Require project ownership review plus separate payout proof, exact chain, expiry, revocation and a documented approval ID. The production registry is deliberately empty. Synchronize the approved registry to the on-chain reviewer, verify recipient again before confirmation and handle reorgs. Never use a default developer address for donations. Donors pay gas separately. Guide takes no donation fee.

Prepare a separately reviewed release for any public transaction. It must bind authenticated users to persisted invoices, entitlement fulfillment, reconciliation and refunds. Verify official router and asset addresses, allowance limits, slippage and deadlines before any swap integration. No swap execution, automatic subscriptions, native delegation, financial payouts or minting are active. The marketplace shows illustrative service budgets only. Prices and allocations have not been approved.

## Navigation
Use #finance/give, #finance/earn, #finance/trade, #finance/stake and #finance/history. Project links use #project/ID/qa, /knowledge, /updates and /quests. Alerts refresh on demand. Saved simulator scenarios, optional balances and tool preferences use local browser storage. Clear site data to erase them. Finance explanations use curated context. They cannot execute wallet actions.
