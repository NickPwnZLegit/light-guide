# Lightchain AI integration (Testnet)

This project uses the official Lightchain AI Developer API through Vercel serverless functions. The browser must never receive the API key.

## Provider and network

- Provider: Lightchain AI Developer API
- Initial network: Testnet (chain ID 8200)
- Base URL: https://chat-api.testnet.lightchain.ai/v1
- Models: fetched dynamically from GET /v1/models
- Chat: POST /v1/chat/completions
- Authentication: Authorization: Bearer <API key>

The API is OpenAI-compatible, but current documentation specifies text-only messages, no tools/function calling, one choice, and no usage token counts. Each completion is an on-chain job and may consume the prepaid LCAI balance associated with the key.

## Vercel configuration

Add this variable privately in the Vercel project settings:

- Name: LIGHTCHAIN_API_KEY
- Value: newly rotated incentive key
- Environment: Preview (initial testing only)

Do not add the key to GitHub, .env files committed to the repository, browser code, screenshots, or client-side environment variables. After adding or changing it, redeploy the Preview branch.

## Endpoints implemented

- GET /api/lightchain/models: retrieves the models available to the configured key.
- POST /api/lightchain/chat: validates a short text conversation, verifies the requested model against the live model list, and forwards the request server-side.

The chat endpoint returns the answer and the provider's Lightchain job metadata. It does not expose the API key.

## Before public release

- Confirm incentive terms and approved project attribution with the program team.
- Keep the key restricted to Preview until testing is complete.
- Confirm the account's prepaid test balance and spend cap before repeated calls.
- Add application-level abuse protection and usage controls before public exposure. Serverless in-memory counters are not a reliable global rate limiter.
- Do not send private member records, wallet secrets, or other confidential data to the model.
- Test successful requests, invalid keys, unavailable models, insufficient balance (402), and rate limits (429).

## Documentation

- https://docs.lightchain.ai/docs/developer-api/overview
- https://docs.lightchain.ai/docs/developer-api/quickstart
- https://docs.lightchain.ai/docs/developer-api/api-reference
