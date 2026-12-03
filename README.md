# TraceDD

Cited due diligence for long-tail Solana tokens. Paste a mint or ticker and TraceDD calls the CoinGecko API, then returns a one-page memo where every figure links to the response it came from.

This project was built for the CoinGecko Long Tail Solana hackathon, AI Agents track, December 2026. It is informational only and is not financial advice.

## What it does

- Accepts a Solana mint address or a ticker symbol.
- Calls the CoinGecko Pro API from the Next.js server. The API key never reaches the browser.
- Renders a rule-based memo with PASS, CAUTION, or FAIL, plus price, liquidity, holders, pools, price action, and peer comparison.
- Every numeric line carries a citation chip. Opening a chip shows the endpoint, fetch time, latency, and the raw JSON snippet.
- Offers a compare view for two tokens, a quote check for swap prices, a Telegram bot, and a Solana Action endpoint.

## Features

- Token checker at `/app` with a tool-call log and sources drawer.
- Compare view at `/compare` for two mints side by side.
- Quote check that grades a quoted price against the onchain market price.
- Move explainer for tokens with a large recent move.
- Telegram bot with `/start` and `/check <mint or ticker>`.
- Solana Action at `GET /api/actions/check?mint=` with discovery at `/.well-known/solana/actions.json`.
- Replay mode that serves saved fixtures without calling CoinGecko.
- In-app docs at `/docs`, mirrored from the `docs/` folder.

## Tech stack

- Next.js 14, React 18, TypeScript.
- Tailwind CSS.
- CoinGecko Pro API, Onchain endpoints with network id `solana`.
- Telegram Bot API (long polling locally, webhook on Cloudflare Workers).
- Vercel for the web app, Cloudflare Workers for the Telegram webhook.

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
| `GITHUB_URL` | No | Public repository URL. Empty shows Not set yet. |
| `CONTEST_URL` | No | Contest listing URL. Empty shows Not set yet. |
| `BUILDER_KIT_URL` | No | Long Tail Builder Kit URL. |
| `LLM_PROVIDER`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY` | No | Reserved. The memo is rule-based and does not require a model key. |

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server. |
| `npm run build` | Production build. Also used by Vercel. |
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

## How Solana is used

- Every onchain call uses network id `solana`.
- Input is validated as a base58 mint of 32 to 44 characters, with a ticker search fallback. Anything else is rejected before any fetch.
- Shown addresses link to Solana Explorer and Solscan. Tokens use `solscan.io/token`. Wallets and pools use `solscan.io/account`.
- The memo links to Jupiter with the mint prefilled (`https://jup.ag/swap/SOL-<mint>`). TraceDD does not submit transactions.
- `GET /api/actions/check?mint=` returns a Solana Action traffic-light summary and the memo URL.

## Decision and quote rules

Decision:

- FAIL when the honeypot flag is yes, or when mint authority is on and liquidity is under $10k and the top 10 hold over 50 percent.
- CAUTION when any one of those three core flags is present, or when freeze authority is on.
- PASS otherwise. Missing data stays missing and is shown as data unavailable.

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
app/            Next.js pages, landing, checker, compare, docs, API routes
components/     Checker, memo view, citations, sources drawer, quote check
lib/            CoinGecko client, check pipeline, rules, memo builder, fixtures
telegram/       Long-polling Telegram bot used for local development
workers/        Cloudflare Worker that serves the Telegram webhook
scripts/        Fixture refresh script
docs/           In-app documentation pages
public/         Static assets and brand icons
```

## Demo data

`DEMO_MODE=replay` serves the saved BONK and Wojak fixtures in `lib/fixtures/` and does not call CoinGecko. Use it when the live API is unavailable during a recording.

## Attribution and license

Powered by the CoinGecko API. Follow the CoinGecko attribution guide at `https://brand.coingecko.com/resources/attribution-guide`.

MIT license. See LICENSE.
