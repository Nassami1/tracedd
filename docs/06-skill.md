# Skill

A Skill is a folder of instructions for an agent. TraceDD's skill does not replace the app. The agent reads it, then calls the running TraceDD server. The CoinGecko key stays on that server.

The agent may repeat a figure only when the memo cites it. Unknown mint authority, freeze authority, honeypot, or top-10 share stays unknown.

The folder in this repo is `tracedd-skill/`. `SKILL.md` is the entry. `references/` holds the decision rules, confidence rules, citation policy, API routes, and workflows. `examples/` holds a token check, a wallet digest, and a watch payload. `scripts/tracedd-client.ts` calls `POST /api/check`.

---

## Add it to an agent

- Start the server first. Follow the README Quickstart: clone, `npm install`, copy `.env.example` to `.env.local`, set `COINGECKO_API_KEY`, then `npm run dev`.
- Copy `tracedd-skill` to `.cursor/skills/tracedd-skill`. Leave `SKILL.md` at the top. Keep `references/`, `examples/`, and `scripts/` beside it. For another agent, put that same folder in that agent's skills directory.
- Local checks use `http://localhost:3000`. The client reads `BASE_URL` and falls back to that address. For a deployed app, set `BASE_URL` to your host before the command.
- From the repo root run `npx tsx tracedd-skill/scripts/tracedd-client.ts BONK`. Success is four lines: symbol and decision, Risk, Confidence, then gaps or `Key fields present`.
- Paste this to the agent: `Check the Solana token BONK with TraceDD. Use the running server and repeat only cited figures.`

---

## If it fails

- `fetch failed` means the server is not running. Start it with `npm run dev`.
- `COINGECKO_API_KEY is missing on the server.` means `.env.local` has no key. Set it and restart the server.
- `CoinGecko rate limit. Wait a minute and retry.` means the plan limit was hit. Wait, then run the same command.
