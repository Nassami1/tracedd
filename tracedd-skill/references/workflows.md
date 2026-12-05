# Workflows

## Token

1. `POST /api/check` with a mint or ticker such as `BONK`.
2. Read `decision` before `risk`. If the decision is `INSUFFICIENT DATA`, say which fields are missing. Do not call it safe.
3. Repeat a number only if its line has a citation id that exists in `sources`.

## Wallet

1. Ask for a base58 address. Do not ask the user to connect a wallet.
2. `POST /api/wallet`.
3. Report `coverage.checked` of `coverage.found`, then any `errors`.
4. Open `/app?q=<mint>` for a holding that needs the full memo.

## Watch

1. The page creates `tracedd.watch.id` and loads `GET /api/watch?id=`.
2. Adding a token and pressing Check calls `POST /api/watch`. The first snapshot does not alert.
3. The user gets their chat id from `/start` on @TraceDDRadarBot.
4. Production scheduling is the Vercel cron `0 8 * * *` on `/api/cron/watch`. The live server stores the list when `KV_REST_API_URL` and `KV_REST_API_TOKEN` are set. Otherwise `persisted` is false. A local server without those variables uses `data/watchlist.json`.
