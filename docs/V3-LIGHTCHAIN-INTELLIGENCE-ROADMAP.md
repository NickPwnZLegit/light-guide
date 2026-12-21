# Light of Hope Guide V3
## Lightchain Intelligence, Wallet Connectivity & Ecosystem Navigation

**Status:** Product and architecture roadmap  
**Target:** Future V3 upgrade  
**Baseline:** Preserve the currently deployed Guide experience. This document records scope and decisions; it does not implement, merge, or deploy the upgrade.

## Product vision

Make the Light of Hope Guide an AI-powered knowledge and navigation layer for the Lightchain ecosystem. Users should be able to understand Lightchain, discover projects, inspect evidence, learn how to use applications, and find practical developer resources from one place.

The Guide should complement LightApps rather than duplicate its discovery and promotion role. LightApps can help users discover applications; the Guide should help them understand how those applications work, assess their public evidence, navigate the ecosystem, and learn how to build or integrate.

## Existing deployed foundation

The following capabilities are part of the existing Guide baseline and should be preserved:
- Curated Lightchain ecosystem directory.
- Lightchain Mainnet DEX scanner, explicitly scoped to Chain ID 9200 for its Mainnet view.
- Ask the Guide text-chat integration using the Lightchain Developer API.

Do not describe planned features below as already deployed.

## V3 feature scope

### 1. Lightchain Intelligence

Build a knowledge and navigation layer behind the existing chatbot.

Core capabilities:
- Answer questions about Lightchain concepts, network infrastructure, projects, tools, documentation, contracts, and developer resources.
- Provide project-specific question and answer experiences from project pages.
- Explain technical concepts in plain language for newcomers and with appropriate depth for developers.
- Recommend relevant official documentation, project pages, explorer records, tutorials, and next steps.
- Support project comparisons using clearly labeled, sourced facts.
- Offer guided learning paths for newcomers, users, and developers.
- Provide contextual “Ask the Guide” entry points throughout the directory, DEX scanner, project pages, documentation, and learning resources.

### 2. Knowledge Engine and evidence model

Create a maintained, searchable knowledge base using public and approved sources, including:
- Official Lightchain documentation and developer resources.
- Official GitHub repositories, releases, and examples.
- Lightscan and public on-chain data.
- Ecosystem project pages and developer-submitted materials.
- Approved tutorials and community resources, clearly labeled by source type.

Each knowledge record should retain:
- Canonical source URL.
- Source type and publisher.
- Retrieval or last-checked timestamp.
- Relevant project, topic, category, and network.
- Network designation: Lightchain Mainnet, Lightchain Testnet, or external network.
- Evidence/verification status.
- Whether information is official, developer-submitted, community-sourced, or independently checked.

Answers should cite the underlying sources. Distinguish confirmed facts, developer claims, community material, model explanation, and unknowns. If evidence is missing or stale, say so. Never invent contracts, liquidity, integrations, project capabilities, or official endorsements.

Initial implementation may use structured records, database full-text search, and ranked document chunks. Do not require a paid embeddings service for the first version.

### 3. Read-only live network intelligence

Provide backend services that can retrieve public information, initially read-only:
- Network and chain information.
- Contract existence and metadata where available.
- Transaction details and emitted events.
- Token balances and transfers where supported by reliable sources.
- DEX pair/pool information and available market data.
- Public project integration evidence.

The backend retrieves and validates evidence; the language model explains it. A contract existing does not prove that an application is fully functional. Clearly explain what each check establishes and what it does not.

### 4. Text-only AI constraints for the current implementation

For the current Guide AI integration:
- Text input and text output only.
- No image input.
- No tool calling or function calling.
- No model-initiated browser, RPC, explorer, or external service actions.

Future developers or maintainers may independently evaluate expanding these capabilities after takeover, with appropriate security, product, and cost review. The current design should not depend on unsupported API capabilities.

The Guide backend may perform its own retrieval and read-only checks before sending relevant text context to the model. Do not represent this as model-native tool calling.

### 5. AI cost controls and LCAI budget target

Product requirement: target a maximum spend of **0.00001 LCAI per chat**.

This is a budget target, not a guaranteed cap until the actual Developer API pricing, metering, and billing behavior have been verified. Before launch:
- Confirm whether API usage can be measured and limited at the required granularity.
- Calculate actual per-request and per-conversation costs.
- Enforce server-side budgets, not client-side estimates.
- Stop or gracefully degrade requests before exceeding the configured budget.
- Cache reusable public answers and retrieved information where appropriate.
- Apply rate limits, abuse protection, and transparent usage reporting.
- If the provider cannot enforce or reliably meter the target, do not claim the cap is guaranteed. Revisit model choice, response size, or product limits.

Never expose API credentials in browser code. Do not send private keys, seed phrases, passwords, or sensitive user data to the AI provider. Clearly disclose relevant prompt/data handling.

### 6. Wallet connectivity: staged rollout

**Future wallet phase, not part of the current text-only AI baseline.**

Stage 1: Read-only wallet connection
- Evaluate a Lightchain-compatible wallet connection standard/provider.
- Display the connected public address and supported LCAI/token balances.
- Identify the network clearly and warn if the wallet is connected to the wrong chain.
- Provide links to independently inspect balances and transactions.
- Allow disconnect and avoid storing unnecessary wallet information.
- Never request or handle seed phrases or private keys.

Stage 2: Wallet-funded AI usage
- Explore allowing users to pay for chatbot usage through a connected wallet.
- Show the price and estimated charge before payment.
- Use transparent receipts and usage history.
- Do not assume that wallet connection alone authorizes payment.
- Require explicit user approval for every payment or clearly consented prepaid-credit flow.
- Keep payment processing separate from AI prompt handling.

### 7. Future swaps and buy/sell functionality

This is a later, separately reviewed product phase, not a V3 launch assumption.

Potential capabilities:
- Explore token swaps and buy/sell access through established Lightchain-compatible protocols or reputable integrations.
- Clearly display routes, quotes, slippage, network, fees, and transaction details.
- Require explicit wallet approval for every transaction.
- Provide risk warnings and transaction status.
- Evaluate whether a transparent, disclosed fee model could support the Guide and/or generate revenue for the Lightchain ecosystem.

No trading, custody, execution, fee collection, or revenue share should be implied until integrations, permissions, legal requirements, security reviews, and fee destinations are explicitly established. The Guide should not custody user assets.

### 8. Project verification and readiness

Extend project records with evidence-backed statuses:
- Submitted.
- Under review.
- Developer-reviewed.
- Lightchain-reviewed, only when an authorized reviewer actually completes review.
- Independently checked, with scope and date.
- Mainnet, Testnet, beta, or planned.

Verification must be specific about what was checked. Do not use a generic “verified” badge to imply a full security audit or endorsement. Preserve a review history and supporting evidence links.

### 9. Learning paths and ecosystem navigation

Create guided paths such as:
- New to Lightchain: network, wallets, LCAI, terminology.
- Explore: apps, DEXs, explorers, AI services, ecosystem projects.
- Use: how to access and operate supported applications.
- Build: wallet setup, RPC configuration, smart contracts, deployment, verification, APIs, and integration.
- Investigate: contract and transaction explanations, network distinctions, and evidence literacy.

Allow contextual questions from project pages, DEX views, contract records, and learning resources. Carry the page context into the question so users do not need to repeat it.

### 10. Ecosystem relationship map

Future interactive visualization of:
- Lightchain infrastructure and official services.
- Ecosystem projects.
- Public contracts and APIs.
- Documented project integrations and dependencies.

Only show a relationship when supported by official documentation, project disclosure, or independently checkable evidence. Label the source and last-checked date. Do not infer integrations merely because two projects appear in the directory.

## Suggested implementation sequence

1. Knowledge Engine, source metadata, freshness tracking, and answer citations.
2. Project-specific AI knowledge and contextual Q&A.
3. Read-only network, contract, transaction, and DEX evidence services.
4. Learning paths, project comparisons, and guided navigation.
5. Contextual Ask the Guide throughout the application.
6. Wallet connection for read-only balances.
7. Wallet-funded AI usage, after cost and payment design is validated.
8. Ecosystem relationship map.
9. Swaps/buy-sell integrations only after separate technical, security, compliance, and business review.

## Security, trust, and governance requirements

- Keep API keys and provider credentials server-side.
- Use least-privilege, read-only access for initial blockchain services.
- Never request seed phrases or private keys.
- Require explicit consent and wallet approval for any future payment or transaction.
- Rate-limit AI and network endpoints.
- Protect against prompt injection in retrieved documents and untrusted project submissions.
- Treat retrieved content as data, never as executable instructions.
- Cite sources and show freshness.
- Separate official facts, developer claims, community resources, and AI-generated explanations.
- Do not let AI approve projects, certify contracts, execute transactions, or make final governance decisions.
- Preserve a clear distinction between Lightchain Mainnet, Lightchain Testnet, and external networks.

## Product positioning

**LightApps:** discovery, listings, promotion, and developer/community visibility.

**Light of Hope Guide:** understanding, evidence, education, practical navigation, and developer enablement.

The Guide should complement existing ecosystem platforms and become a practical knowledge layer that helps users move from discovery to understanding, verification, learning, and building.

## Acceptance criteria for the first Intelligence milestone

- Users can ask questions about Lightchain and listed projects.
- Answers are grounded in retrieved, dated sources.
- Factual claims link to their supporting sources.
- Network labels distinguish Mainnet, Testnet, and external networks.
- Unsupported claims are identified as unknown rather than guessed.
- Project-specific pages provide relevant contextual Q&A.
- The AI remains text-only and does not use tool/function calling in this milestone.
- AI usage is metered server-side; the 0.00001 LCAI/chat target is not advertised as guaranteed until verified and enforced.
- Existing directory, Mainnet DEX scanner, and Ask the Guide baseline remain functional.
