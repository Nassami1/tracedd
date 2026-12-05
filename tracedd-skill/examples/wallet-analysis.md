# Wallet example

Request:

```json
{ "address": "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263" }
```

That string is a mint, so the API rejects it as a wallet only when it fails the address check. A real wallet returns `coverage`, `errors`, and `holdings`.

If `errors` contains `Token-2022 balances: ...` and SPL succeeded, report both. Do not treat the missing program as an empty balance.

`DEMO_MODE=replay` returns one saved BONK holding and does not call RPC or CoinGecko.
