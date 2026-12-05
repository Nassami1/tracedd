# How CoinGecko API is used

Every call runs on the server. The browser never sees the key.

---

## Access

- Base URL: `https://pro-api.coingecko.com/api/v3`
- Header: `x-cg-pro-api-key`
- Network id on every onchain call: `solana`
- Successful responses stay in memory for 5 minutes. Errors stay for 30 seconds.
- HTTP 429 and 5xx are retried twice, then the error is shown.
- A memo line with a digit and no citation is dropped.

---

## Token identity and market

- **Token info** — `GET /onchain/networks/solana/tokens/{address}/info`
  Name, GT score, mint authority, freeze authority, honeypot flag, and top-10 share.
- **Token data** — `GET /onchain/networks/solana/tokens/{address}`
  Price, liquidity, volume, market cap, and FDV. The quote check uses this price.
- **Ticker search** — `GET /onchain/search/pools?network=solana`
  Turns a ticker into a mint and finds peer pools.

---

## Pools, holders, and trades

- **Pools** — `GET /onchain/networks/solana/tokens/{address}/pools`
  Deepest pool, DEX, pool age, and the daily price change.
- **Top holders** — `GET /onchain/networks/solana/tokens/{address}/top_holders`
  Holder list. This endpoint is beta, so the timestamp is shown.
- **Recent trades** — `GET /onchain/networks/solana/tokens/{address}/trades`
  Buy and sell mix on the page CoinGecko returns. It is not the full day.

---

## History and context

- **Daily candles** — `GET /onchain/networks/solana/tokens/{address}/ohlcv/day`
  Sparkline and the weekly change.
- **Trending pools** — `GET /onchain/networks/solana/trending_pools`
  Whether the token is on the first page of Solana trending pools.
- **Insights** — `GET /insights?coin_id=`
  A CoinGecko insight when the token has a coin id. Used only by the move explainer.

---

## What is not CoinGecko

Wallet balances come from Solana RPC. A Jupiter quote comes from the Jupiter lite API. Those figures are cited to their own source.
