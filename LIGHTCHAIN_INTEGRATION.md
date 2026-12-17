# Lightchain AI integration (Mainnet)

This project uses the official Lightchain AI Developer API through Vercel serverless functions. The browser must never receive the API key.

## Provider and network

- Provider: Lightchain AI Developer API
- Network: Mainnet (the incentive-program sponsor confirmed this key was issued for Mainnet)
- Base URL: https://chat-api.mainnet.lightchain.ai/v1
- Models: fetched dynamically from GET /v1/models
- Chat: POST /v1/chat/completions
- Authentication: Authorization: Bearer <API key>

The API is OpenAI-compatible. The program team confirmed this project's incentive key is active on Mainnet, is tied to the program sponsor wallet, and is already authorized. The key has a 1,000 LCAI spending cap; calls are paid from the program's sponsored balance until that cap is consumed. The project does not need to create a wallet, deposit funds, or claim credits.

Use model IDs returned dynamically by GET /v1/models. Do not hardcode a model ID.

## Vercel configuration

Keep this variable private in the Vercel project settings:

- Name: LIGHTCHAIN_API_KEY
- Value: sponsor-issued incentive key (never copy it into source code)
- Environment: Preview (initial testing only)

Do not add the key to GitHub, committed .env files, browser code, or client-side environment variables. After changing code or environment variables, redeploy the Preview branch.

## Endpoints implemented

- GET /api/lightchain/models: retrieves the models available to the configured key.
- POST /api/lightchain/chat: validates a short text conversation, verifies the requested model against the live model list, and forwards the request server-side.

The chat endpoint returns the answer and the provider's Lightchain job metadata. It does not expose the API key. Provider error codes are returned in a limited diagnostic form without exposing authorization headers or the key.

## Before public release

- Keep the key restricted to Preview until testing is complete.
- Confirm the incentive program's usage cap and status before public exposure.
- Add application-level abuse protection and usage controls before public exposure. Serverless in-memory counters are not a reliable global rate limiter.
- Do not send private member records, wallet secrets, or other confidential data to the model.
- Test successful requests, invalid keys, unavailable models, sponsored-cap/balance errors (402), and rate limits (429).

## Documentation

- https://docs.lightchain.ai/docs/developer-api/overview
- https://docs.lightchain.ai/docs/developer-api/quickstart
- https://docs.lightchain.ai/docs/developer-api/api-reference
