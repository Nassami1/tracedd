# TraceDD

Use this skill when checking a Solana token, a pasted wallet, or a watchlist. TraceDD does not connect a wallet and does not send a transaction.

## Rules

- Every number in a memo comes from a CoinGecko response or a Solana RPC response. Open the citation before repeating a figure.
- Unknown is not false and not safe. A missing mint authority, freeze authority, honeypot flag, or top-10 share is `INSUFFICIENT DATA`, not `PASS`.
- A known honeypot, or mint authority on with liquidity under $10k and top 10 over 50%, is still `FAIL`.
- Do not invent a price, a holder percent, or a reason the API did not return.
- The model comment is optional. Drop any sentence that is not tied to a fact id.

## How to call it

Use the live server at `https://tracedd.vercel.app`. No install, no API key, no `npm run dev`.

From the repo root:

`BASE_URL=https://tracedd.vercel.app npx tsx tracedd-skill/scripts/tracedd-client.ts BONK`

The client POSTs `/api/check` on that host. Success is four lines: symbol and decision, Risk, Confidence, then stale or missing fields, or `Key fields present`.

Local dev is optional. Follow the README Quickstart (`npm install`, `.env.local`, `COINGECKO_API_KEY`, `npm run dev`). Without `BASE_URL` the client uses `http://localhost:3000`.

- `POST /api/check` with `{ "q": "<mint or ticker>" }`
- `POST /api/wallet` with `{ "address": "<base58>" }`
- `POST /api/watch` with `{ "id", "chatId", "items": [{ "query": "<mint or ticker>" }] }`
- `GET /api/jupiter?mint=<mint>` for a 1 SOL quote

## Read next

- `references/workflows.md`
- `references/risk-engine.md`
- `references/confidence-rules.md`
- `references/citation-policy.md`
- `references/api-reference.md`
