# How Solana is used

Onchain CoinGecko calls use network id `solana`.

A mint must be base58, 32 to 44 characters. Anything else that looks like a short ticker is searched. Anything else is rejected before a fetch.

The memo links each shown address to Solana Explorer and Solscan. Tokens use `solscan.io/token`. Wallets and pools use `solscan.io/account`. Links open in a new tab. An address that fails the base58 check is not linked.

The memo also links to Jupiter with the mint filled in. TraceDD does not send a transaction.

`GET /api/actions/check?mint=` returns a Solana Action summary and the memo URL.
