# How CoinGecko API is used

Every call is made on the server with the header `x-cg-pro-api-key`. The browser never sees the key. Results are cached in memory for 5 minutes. A 429 or 5xx response is retried twice with backoff.

| Feature | Endpoint | Why |
| --- | --- | --- |
| Security, score, authorities, holder distribution | `/onchain/networks/solana/tokens/{address}/info` | Mint, freeze, honeypot, GT score, top-10 share |
| Price, liquidity, volume, market cap | `/onchain/networks/solana/tokens/{address}` | Market price for the memo and the quote check |
| Pools, DEX, age, daily change | `/onchain/networks/solana/tokens/{address}/pools` | Deepest pool |
| Top holders | `/onchain/networks/solana/tokens/{address}/top_holders` | Holder list. Beta, timestamp is shown |
| Daily OHLCV | `/onchain/networks/solana/tokens/{address}/ohlcv/day` | Weekly change and sparkline |
| Recent trades | `/onchain/networks/solana/tokens/{address}/trades` | Buy and sell mix on the returned page |
| Ticker and peers | `/onchain/search/pools?network=solana` | Resolve a ticker and find comparables |
| Trending pools | `/onchain/networks/solana/trending_pools` | Move context |
| Insights | `/insights?coin_id=` | Move explainer when a coin id exists |

A memo line that contains a digit and has no citation is dropped.
