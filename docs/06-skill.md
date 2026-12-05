# Skill

The TraceDD skill is the folder tracedd-skill in this repo. An agent reads SKILL.md, then calls a TraceDD server that is already running. The agent does not hold the CoinGecko key.

Use it to check a Solana token by mint or ticker. The server returns a decision (PASS, CAUTION, FAIL, or INSUFFICIENT DATA), a risk level, a confidence score for each field, and citations. Ask for this when a price, a holder share, or a safety claim needs to stay tied to the CoinGecko response. If mint authority, freeze authority, the honeypot flag, or the top-10 share is missing, the decision is INSUFFICIENT DATA.

Use it to read a Solana address you paste. The digest reports how many holdings were fully checked, separates native SOL, SPL, and Token-2022, and surfaces a partial RPC error. It does not connect a wallet or ask for a signature.

Use it to check a watchlist the app has saved. The first snapshot does not alert. A later check can flag a liquidity drop, a top-10 share that crosses the threshold, mint or freeze turning on, a new pool, or a rise in sell share. A missing value is not treated as zero.

Use it to read a 1 SOL Jupiter quote for a mint: price impact, slippage, and the route. The quote does not submit a swap.

---

## Add it to an agent

Give your agent this prompt. It is the whole install.

```
Add the TraceDD skill from https://github.com/Nassami1/tracedd.

Copy the folder tracedd-skill to .cursor/skills/tracedd-skill. Leave SKILL.md at the top of that folder. Keep references/, examples/, and scripts/ beside it. Do not rename the folder. If this agent does not load skills from .cursor/skills, put that same folder in this agent's skills directory and keep the name tracedd-skill.

Read SKILL.md and follow it. The skill is instructions for the running TraceDD server. It does not call CoinGecko itself, and the CoinGecko key stays on that server. Repeat a number only when the response cites it. Unknown mint authority, freeze authority, honeypot, or top-10 share is INSUFFICIENT DATA, not PASS. Do not connect a wallet and do not send a transaction.

Use the live server at https://tracedd.vercel.app. No install, no API key, no npm run dev. From the repo root, confirm with BASE_URL=https://tracedd.vercel.app npx tsx tracedd-skill/scripts/tracedd-client.ts BONK. The client POSTs /api/check on that host. Success is four lines: symbol and decision, Risk, Confidence, then stale or missing fields, or the line Key fields present.

Local dev is optional: npm install, copy .env.example to .env.local, set COINGECKO_API_KEY, then npm run dev. The client then uses http://localhost:3000 unless BASE_URL is set.
```

---

## If it fails

- fetch failed means the server is not running. Start it with npm run dev.
- COINGECKO_API_KEY is missing on the server. means .env.local has no key. Set it and restart the server.
- CoinGecko rate limit. Wait a minute and retry. means the plan limit was hit. Wait, then run the same command.
