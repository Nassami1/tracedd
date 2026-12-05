# TraceDD

<img width="2000" height="475" alt="TraceDD" src="https://github.com/user-attachments/assets/088edbc0-c79c-46ce-af17-604097a8b9eb" />

Cited due diligence for long-tail Solana tokens. Paste a mint or ticker and TraceDD calls the CoinGecko API, then returns a one-page memo where every figure links to the response it came from.

This project was built for the CoinGecko Long Tail Solana hackathon, AI Agents track, December 2026. It is informational only and is not financial advice.

## Features

TraceDD is a cited Solana token check. The CoinGecko key stays on the server. A line that contains a digit and has no citation is not shown.

---

### Token memo

`/app` accepts a mint or a ticker. The memo shows price, liquidity, holders, pools, price action, and peers. Each number has a citation chip with the endpoint, fetch time, and a JSON snippet. BONK and Wojak are one-click examples.

The decision is PASS, CAUTION, FAIL, or INSUFFICIENT DATA. Unknown mint authority, freeze authority, honeypot, or top-10 share is INSUFFICIENT DATA, not PASS. A known honeypot, or mint authority on with liquidity under $10k and top 10 over 50%, is FAIL.

Risk is Low, Medium, High, or Critical. Low is only a PASS. Confidence is scored per field and each field is marked present, missing, or stale.

A large daily move opens a short explainer. The same page can compare a quoted price with the CoinGecko price, and can request a Jupiter quote for 1 SOL. TraceDD does not send a transaction.

---

### Compare

`/compare` checks two mints and shows the same fields side by side, including risk and confidence.

---

### Wallet digest

`/wallet` takes a pasted Solana address. There is no wallet connection and no signature. Native SOL, SPL, and Token-2022 balances are cited separately. Up to eight holdings worth at least $1 get a full memo. The page states how many assets were fully checked and shows any RPC error.

---

### Watchlist

`/watch` stores a list on the server. The first check saves a baseline and does not alert. Later checks can flag a liquidity drop, a top-10 cross, mint or freeze turning on, a new pool, or a jump in sell share. A missing number is not treated as zero. Alerts can go to Telegram. `GET /api/cron/watch` runs that check daily.

---

### Telegram, Action, and replay

The bot is [@TraceDDRadarBot](https://t.me/TraceDDRadarBot). `/check` uses the same memo as the site.

`GET /api/actions/check?mint=` is a Solana Action. Discovery is `/.well-known/solana/actions.json`.

`DEMO_MODE=replay` serves the saved BONK and Wojak fixtures and does not call CoinGecko.

---

### Docs and comments

`/docs` renders the pages in `docs/`. An optional comment button calls `POST /api/explain`. A sentence is kept only when it names a fact already in the memo. Without `LLM_API_KEY` the button errors and the rest of the app still runs.

---

### Skill

The TraceDD skill is the folder `tracedd-skill` in this repo. An agent reads `SKILL.md`, then calls a TraceDD server that is already running. The agent does not hold the CoinGecko key.

Use it to check a Solana token by mint or ticker. The server returns a decision (PASS, CAUTION, FAIL, or INSUFFICIENT DATA), a risk level, a confidence score for each field, and citations. Ask for this when a price, a holder share, or a safety claim needs to stay tied to the CoinGecko response. If mint authority, freeze authority, the honeypot flag, or the top-10 share is missing, the decision is INSUFFICIENT DATA.

Use it to read a Solana address you paste. The digest reports how many holdings were fully checked, separates native SOL, SPL, and Token-2022, and surfaces a partial RPC error. It does not connect a wallet or ask for a signature.

Use it to check a watchlist the app has saved. The first snapshot does not alert. A later check can flag a liquidity drop, a top-10 share that crosses the threshold, mint or freeze turning on, a new pool, or a rise in sell share. A missing value is not treated as zero.

Use it to read a 1 SOL Jupiter quote for a mint: price impact, slippage, and the route. The quote does not submit a swap.

#### Add it to an agent

Give your agent this prompt. It is the whole install.

```
Add the TraceDD skill from https://github.com/Nassami1/tracedd.

Copy the folder tracedd-skill to .cursor/skills/tracedd-skill. Leave SKILL.md at the top of that folder. Keep references/, examples/, and scripts/ beside it. Do not rename the folder. If this agent does not load skills from .cursor/skills, put that same folder in this agent's skills directory and keep the name tracedd-skill.

Read SKILL.md and follow it. The skill is instructions for the running TraceDD server. It does not call CoinGecko itself, and the CoinGecko key stays on that server. Repeat a number only when the response cites it. Unknown mint authority, freeze authority, honeypot, or top-10 share is INSUFFICIENT DATA, not PASS. Do not connect a wallet and do not send a transaction.

Use the live server at https://tracedd.vercel.app. No install, no API key, no npm run dev. From the repo root, confirm with BASE_URL=https://tracedd.vercel.app npx tsx tracedd-skill/scripts/tracedd-client.ts BONK. The client POSTs /api/check on that host. Success is four lines: symbol and decision, Risk, Confidence, then stale or missing fields, or the line Key fields present.

Local dev is optional: npm install, copy .env.example to .env.local, set COINGECKO_API_KEY, then npm run dev. The client then uses http://localhost:3000 unless BASE_URL is set.
```

The same text is on `/skill` and in `docs/06-skill.md`, with a Copy prompt button.

## Tech stack

- Next.js 14, React 18, TypeScript.
- Tailwind CSS.
- CoinGecko Pro API, Onchain endpoints with network id `solana`.
- Telegram Bot API. Long polling locally (`npm run bot`). Production webhook is `POST /api/telegram/webhook` on the same Vercel app. Cloudflare Workers is an optional second host.
- Vercel for the web app.

## Requirements

- Node.js 20 or newer.
- A CoinGecko Analyst plan API key.
- Optional: a Telegram bot token from BotFather.

## Quickstart

```bash
npm install
```

Create the local environment file:

```bash
copy .env.example .env.local
```

Fill in `COINGECKO_API_KEY` in `.env.local`. Never commit that file.

```bash
npm run dev
```

Open `http://localhost:3000` for the landing page and `http://localhost:3000/app` for the checker. BONK and the Wojak mint are available as one-click examples.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `COINGECKO_API_KEY` | Yes | CoinGecko Analyst key. Server only. |
| `BRAND_NAME` | No | Product name shown in the UI. Defaults to TraceDD. |
| `DEMO_MODE` | No | `live` calls CoinGecko. `replay` serves `lib/fixtures/*.json` only. |
| `BASE_URL` | No | Public base URL used in Telegram links. Defaults to `http://localhost:3000`. |
| `TELEGRAM_BOT_TOKEN` | For the bot | Telegram bot token. On Vercel it enables `POST /api/telegram/webhook`. Locally it enables `npm run bot`. |
| `TELEGRAM_WEBHOOK_SECRET` | No | Optional shared secret for Telegram `setWebhook`. Set the same value in Vercel and in the `setWebhook` call. |
| `TELEGRAM_BOT_USERNAME` | No | Username without `@`. Defaults to `TraceDDRadarBot`. Used for the `https://t.me/<username>` link. |
| `DOCS_URL` | No | Public GitBook URL. Empty uses the in-app `/docs` pages. |
| `GITHUB_URL` | No | Public repository URL. Empty uses `https://github.com/Nassami1/tracedd`. |
| `CONTEST_URL` | No | Contest listing URL. Not shown in the header or footer. |
| `BUILDER_KIT_URL` | No | Long Tail Builder Kit URL. Not shown in the header or footer. |
| `LLM_BASE_URL` | No | OpenAI-compatible base URL for the optional comment. Default `https://router.bynara.id/v1`. |
| `LLM_API_KEY` | No | Server-only key for that comment. The checker runs without it. |
| `LLM_MODEL` | No | Model id. Default `deepseek-v4.1-flash`. |
| `SOLANA_RPC_URL` | No | RPC used for wallet balances. Default `https://api.mainnet-beta.solana.com`. |
| `LLM_PROVIDER`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY` | No | Unused. Kept so older env files still parse. |

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server. |
| `npm run build` | Production build. Also used by Vercel. Stop `npm run dev` first. Both write to `.next`. |
| `npm start` | Serve the production build. |
| `npm test` | Run the decision, quote gap, and citation checks in `lib/rules.test.ts`. |
| `npm run fixtures` | Refresh `lib/fixtures` from the live CoinGecko API. Needs `COINGECKO_API_KEY`. |
| `npm run bot` | Run the Telegram bot with long polling. Needs `TELEGRAM_BOT_TOKEN`. |

## How CoinGecko API is used

All calls run on the server with the header `x-cg-pro-api-key`. Responses are cached in memory for 5 minutes for success and 30 seconds for errors. HTTP 429 and 5xx responses are retried twice with backoff.

| Feature | Endpoint | Used for |
| --- | --- | --- |
| Security, GT score, authorities, holder distribution | `GET /onchain/networks/solana/tokens/{address}/info` | Mint authority, freeze authority, honeypot flag, GT score, top-10 share |
| Price, liquidity, volume, market cap, FDV | `GET /onchain/networks/solana/tokens/{address}` | Market price used by the memo and the quote check |
| Pools, DEX, pool age, 24h change | `GET /onchain/networks/solana/tokens/{address}/pools` | Deepest pool, sell and buy counts |
| Top holders | `GET /onchain/networks/solana/tokens/{address}/top_holders` | Pool-linked versus other holders. Beta endpoint, timestamp is shown |
| Daily OHLCV | `GET /onchain/networks/solana/tokens/{address}/ohlcv/day` | Weekly change, sparkline, volume spike |
| Recent trades | `GET /onchain/networks/solana/tokens/{address}/trades` | Sell-pressure note |
| Ticker search and category peers | `GET /onchain/search/pools?network=solana` | Resolve a ticker, find comparables |
| Trending pools | `GET /onchain/networks/solana/trending_pools` | Move context and peer fallback |
| Coin insights | `GET /insights?coin_id=` | Move explainer when the token has a CoinGecko id |

A memo line that contains a digit and has no citation is dropped before render.

Wallet balances do not come from CoinGecko. `/api/wallet` reads SPL, Token-2022, and native SOL balances from the Solana RPC, then runs the same token check on up to four holdings worth at least $1. The balance chip cites the RPC response. Price, liquidity, holders, and the decision cite CoinGecko. `DEMO_MODE=replay` skips both networks and shows a saved BONK holding.

## Risk and confidence

Risk follows the decision:

- Critical when the decision is FAIL. A known honeypot, or mint authority on plus liquidity under $10k plus top 10 over 50 percent, is still FAIL even if another field is unknown.
- High when CAUTION or INSUFFICIENT DATA has at least two known risk flags.
- Medium for any other CAUTION or INSUFFICIENT DATA.
- Low only when the decision is PASS. Unknown essential fields cannot be Low.

Confidence looks at mint authority, freeze authority, honeypot, top 10 holders, liquidity, price, pools, and daily candles. Each field has equal weight. A missing field scores nothing. A field with its own timestamp older than six hours counts half and is marked stale. High means at least 90. The memo lists every field as present, missing, or stale.

## Wallet digest

Open `/wallet` and paste an address. The page shows total value of the checked holdings, a count by risk level, and `Data coverage: X of Y assets fully checked`. Up to 20 balances are priced and up to 8 worth at least $1 are fully checked. SOL, SPL, and Token-2022 each have their own citation. An RPC error is shown and the other programs still load. Copy summary puts the text on the clipboard.

## Token watcher

Open `/watch`, add a mint or ticker, and toggle the rules. The browser keeps an id. `POST /api/watch` saves `{ id, chatId, items }` on the server. With `KV_REST_API_URL` and `KV_REST_API_TOKEN` that store is Vercel KV. Otherwise it is `data/watchlist.json`, which is gitignored. Vercel cron hits `GET /api/cron/watch` daily. A cron run checks at most 24 tokens so the Analyst plan is not flooded. Set `CRON_SECRET` and Vercel sends it as a bearer token.

`POST /api/watch` checks up to eight tokens, one after another. The first check for a token returns no alert. Later checks can fire when:

- liquidity falls by the configured percent (default 30) and both readings exist
- top-10 share crosses the configured percent (default 40) from at or below it
- mint authority changes from revoked to enabled
- freeze authority changes from revoked to enabled
- a pool address is new and its daily volume is at least $10,000
- the sell share of the returned trades rises by 20 points and is at least 60 percent

A missing previous or current number does not fire. If `chatId` and `TELEGRAM_BOT_TOKEN` are set, each alert is sent to Telegram. `/start` replies with the chat id.

## Model comment

The comment button sends the memo facts to `POST /api/explain`. The model must return JSON `[{"text","fact"}]`. A sentence is kept only when its fact key exists and every number in the sentence is already in that fact. Anything else is dropped. Without `LLM_API_KEY`, the button returns an error and the rest of the app still works. Default model is `deepseek-v4.1-flash` at `LLM_BASE_URL`.

## How Solana is used

- Every onchain call uses network id `solana`.
- Input is validated as a base58 mint of 32 to 44 characters, with a ticker search fallback. Anything else is rejected before any fetch.
- Shown addresses link to Solana Explorer and Solscan. Tokens use `solscan.io/token`. Wallets and pools use `solscan.io/account`.
- The memo links to Jupiter with the mint prefilled (`https://jup.ag/swap/SOL-<mint>`). `GET /api/jupiter?mint=` quotes 1 SOL through the Jupiter lite API and shows price impact, slippage, and the route. TraceDD does not submit transactions.
- `GET /api/actions/check?mint=` returns a Solana Action traffic-light summary and the memo URL.

## Decision and quote rules

Decision:

- FAIL when the honeypot flag is yes, or when mint authority is on and liquidity is under $10k and the top 10 hold over 50 percent. Known danger still fails when another field is unknown.
- INSUFFICIENT DATA when mint authority, freeze authority, the honeypot flag, or the top-10 share is missing or unknown, and the known fields are not already a FAIL.
- CAUTION when any one of the three core flags is present, or when freeze authority is on, and the essential fields above are known.
- PASS only when those essential fields are known and no rule fires. Missing data is not treated as safe.

Quote check:

- Absolute gap versus the onchain token price.
- Above 100 bps is FLAG. Above 300 bps is BLOCK.

## Architecture

```text
Landing / Telegram / Blink
        |
        v
Next.js /api  --->  CoinGecko Pro API
        |
        v
Rule memo + citation check
```

The memo is filled from API fields by deterministic rules. There is no model in the request path.

## Telegram bot

The bot runs inside the same Vercel deployment. No separate server is needed.

The webhook route is `POST /api/telegram/webhook`. It uses `TELEGRAM_BOT_TOKEN` from the Vercel environment variables and the same `runCheck` function as `POST /api/check`.

- `/start` explains the bot and gives an example.
- `/check <mint or ticker>` returns the decision, risk lines, price, liquidity, top-10 share, and a link to `/app`.

The site header and footer link to `https://t.me/TraceDDRadarBot` by default. Set `TELEGRAM_BOT_USERNAME` in Vercel to change it.

Local polling for development:

```bash
npm run bot
```

This polls Telegram when `TELEGRAM_BOT_TOKEN` is set. Do not run it at the same time as the webhook, or stop the webhook first with `deleteWebhook`.

Cloudflare Workers alternative:

- The repository also includes `workers/telegram-webhook.ts` and `wrangler.toml`.
- Use it only if you prefer the bot on Cloudflare instead of Vercel. The Vercel webhook above is the default setup. See Deploy the Telegram bot to Cloudflare Workers below.

## Deploy to Vercel

The repository includes `vercel.json` with the Next.js build settings and extended timeouts for the API routes.

1. Push this repository to GitHub.
2. In Vercel, select New Project and import the repository.
3. Keep the framework preset as Next.js. The build command is `npm run build`.
4. Add the environment variables, at minimum `COINGECKO_API_KEY` and `TELEGRAM_BOT_TOKEN`. Also set `BASE_URL` to the production URL, for example `https://tracedd.vercel.app`. Optionally set `TELEGRAM_WEBHOOK_SECRET` to a random string.
5. Deploy. The checker is at `/app`, the docs are at `/docs`, and the Telegram webhook is at `/api/telegram/webhook`.
6. Connect Telegram to the Vercel webhook. Replace `<BOT_TOKEN>`, `<APP_URL>`, and `<SECRET>`:

```bash
curl "https://api.telegram.org/bot<BOT_TOKEN>/setWebhook?url=<APP_URL>/api/telegram/webhook&secret_token=<SECRET>"
```

For example, if the app is at `https://tracedd.vercel.app` and the secret is `abc123`:

```bash
curl "https://api.telegram.org/bot<BOT_TOKEN>/setWebhook?url=https://tracedd.vercel.app/api/telegram/webhook&secret_token=abc123"
```

7. Open Telegram and send `/check BONK` to @TraceDDRadarBot.

Useful optional variables on Vercel: `BRAND_NAME`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_WEBHOOK_SECRET`, `DOCS_URL`, `GITHUB_URL`, `CONTEST_URL`, `DEMO_MODE`.

## Deploy the Telegram bot to Cloudflare Workers

Prerequisites: the web app deployed on Vercel, a Telegram bot token, and `wrangler` installed.

1. Install the CLI:

```bash
npm install -g wrangler
wrangler login
```

2. Set the Worker secrets:

```bash
wrangler secret put TELEGRAM_BOT_TOKEN
wrangler secret put TELEGRAM_WEBHOOK_SECRET
```

3. Edit `wrangler.toml` and set `APP_BASE_URL` to the Vercel URL, for example `https://tracedd.vercel.app`.

4. Deploy:

```bash
wrangler deploy
```

5. Note the Worker URL, for example `https://tracedd-telegram-bot.<account>.workers.dev`, then register it with Telegram. Replace `<BOT_TOKEN>` and `<WORKER_URL>`:

```bash
curl "https://api.telegram.org/bot<BOT_TOKEN>/setWebhook?url=<WORKER_URL>/telegram/webhook&secret_token=<TELEGRAM_WEBHOOK_SECRET>"
```

6. Open Telegram and send `/check BONK` to the bot.

To switch back to local polling during development, delete the webhook with `deleteWebhook` and run `npm run bot`.

## Project structure

```text
app/            Next.js pages, landing, checker, compare, wallet, watch, docs, API routes
components/     Checker, memo view, citations, sources drawer, quote check, wallet, watch
lib/            CoinGecko client, check pipeline, rules, memo builder, wallet, watch, fixtures
telegram/       Long-polling Telegram bot used for local development
workers/        Cloudflare Worker that serves the Telegram webhook
scripts/        Fixture refresh script
docs/           In-app documentation pages
tracedd-skill/  Agent skill: decision rules, citations, and a check client
public/         Static assets and brand icons
```

## Demo data

`DEMO_MODE=replay` serves the saved BONK and Wojak fixtures in `lib/fixtures/` and does not call CoinGecko. Use it when the live API is unavailable during a recording.

## Attribution and license

Powered by the CoinGecko API. Follow the CoinGecko attribution guide at `https://brand.coingecko.com/resources/attribution-guide`.

MIT license. See LICENSE.
