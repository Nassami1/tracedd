# Architecture

```text
Landing / Telegram / Blink
        |
        v
Next.js /api  --->  CoinGecko Pro API
        |
        v
Rule memo + citation check
```

The memo is filled from API fields. There is no model in the request path.

Cache: in-memory, 5 minutes for a successful response, 30 seconds for an error, keyed by path and query.

Decision: FAIL when mint authority is on and liquidity is under $10k and the top 10 hold over 50%, or when the honeypot flag is yes. Any one of those three is CAUTION. Freeze authority on is CAUTION. Missing data stays missing.

Quote check: absolute gap versus the onchain token price. Above 100 bps is FLAG. Above 300 bps is BLOCK.
