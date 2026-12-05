# API

All CoinGecko calls use `https://pro-api.coingecko.com/api/v3` and the header `x-cg-pro-api-key`. The key stays on the server. Successes cache for 5 minutes. Errors cache for 30 seconds. HTTP 429 and 5xx retry twice.

| Route | Body or query | Result |
| --- | --- | --- |
| `POST /api/check` | `{ "q" }` mint or ticker | Memo, decision, risk, confidence, citations |
| `POST /api/compare` | `{ "a", "b" }` | Two memos |
| `POST /api/quote-check` | `{ "mint", "quotedPriceUsd" }` | Gap versus the onchain price. Over 100 bps is FLAG. Over 300 is BLOCK. |
| `GET /api/jupiter?mint=` | token mint | 1 SOL Jupiter quote: price impact, slippage, route |
| `POST /api/wallet` | `{ "address" }` | Digest. No signature. |
| `POST /api/watch` | `{ "id", "chatId", "items": [{ "query" }] }` | Saves the list, then checks up to 8 tokens. `query` is the mint or ticker. `persisted` is false when the list could not be stored |
| `GET /api/watch?id=` | browser id | Saved watchlist |
| `GET /api/cron/watch` | bearer `CRON_SECRET` when set | Checks saved lists, at most 24 tokens |
| `POST /api/explain` | `{ "facts": [{ "key", "label", "display" }] }` | Optional comment. 503 if `LLM_API_KEY` is unset |
| `GET /api/actions/check?mint=` | | Solana Action summary |

Onchain network id is `solana`.
