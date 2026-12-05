# Confidence

`confidenceFrom()` scores these fields with equal weight:

- Mint authority
- Freeze authority
- Honeypot flag
- Top 10 holders
- Liquidity
- Price
- Pools
- Daily candles

A missing field scores 0. A present field whose own timestamp is older than six hours scores half and is marked `stale`. If the field has no timestamp, it is not marked stale just because the HTTP response is new.

High is 90 or above. Medium is 55 to 89. Low is below 55.

The memo renders each field as present, missing, or stale. The note lists the gaps.
