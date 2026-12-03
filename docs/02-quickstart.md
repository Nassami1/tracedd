# Quickstart

You need Node.js 20 or newer.

```bash
npm install
copy .env.example .env.local
```

Put your CoinGecko Analyst key in `COINGECKO_API_KEY`. Do not commit `.env.local`.

```bash
npm run dev
```

Open http://localhost:3000 for the landing page and http://localhost:3000/app for a check.

```bash
npm test
npm run build
```

`DEMO_MODE=replay` serves the saved BONK and Wojak fixtures and does not call CoinGecko.
