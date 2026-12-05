import assert from "node:assert/strict";
import { buildMemo } from "./memo";
import { keepGroundedFacts } from "./explain";
import { decide, confidenceFrom, quoteGap, riskFrom, stripUncited } from "./rules";
import { rankHoldings } from "./wallet";
import { defaultRules, watchHits } from "./watch";
import type { Snapshot } from "./types";
import { authorityOn, changeFromCandles, classifyInput, explorerLinks, peersFrom, pickMint, type Candle } from "./parse";
import type { ToolResult } from "./types";

assert.deepEqual(
  decide({ honeypot: false, mintActive: true, freezeActive: false, lowLiq: true, top10High: true }),
  { decision: "FAIL", reasons: ["mint_authority_active", "liquidity_below_10k", "top10_above_50pct"] },
);
assert.equal(decide({ honeypot: false, mintActive: true, freezeActive: false, lowLiq: false, top10High: false }).decision, "CAUTION");
assert.equal(decide({ honeypot: false, mintActive: false, freezeActive: true, lowLiq: false, top10High: false }).decision, "CAUTION");
assert.equal(decide({ honeypot: false, mintActive: false, freezeActive: false, lowLiq: false, top10High: false }).decision, "PASS");
assert.equal(decide({ honeypot: true, mintActive: false, freezeActive: false, lowLiq: false, top10High: false }).decision, "FAIL");
assert.equal(decide({ honeypot: null, mintActive: false, freezeActive: false, lowLiq: false, top10High: false }).decision, "INSUFFICIENT DATA");
assert.equal(decide({ honeypot: null, mintActive: true, freezeActive: false, lowLiq: true, top10High: true }).decision, "FAIL");
assert.notEqual(riskFrom("INSUFFICIENT DATA", ["honeypot_unknown"]), "Low");

assert.equal(quoteGap(1, 1.004).verdict, "OK");
assert.equal(quoteGap(1, 1.015).verdict, "FLAG");
assert.equal(quoteGap(1, 1.04).verdict, "BLOCK");
assert.equal(quoteGap(2, 1.97).gap_bps, 150);

const kept = stripUncited([{ text: "Price is $1.", cites: ["c1"] }, { text: "Price is $2.", cites: [] }], new Set(["c1"]));
assert.equal(kept.length, 1);

assert.equal(authorityOn("no"), false);
assert.equal(authorityOn("So11111111111111111111111111111111111111112"), true);
assert.equal(authorityOn(null), null);
assert.equal(classifyInput("DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263"), "mint");
assert.equal(classifyInput("BONK"), "ticker");
assert.equal(classifyInput("not a mint!!!"), "bad");
assert.equal(explorerLinks("not-an-address", "token").length, 0);
assert.ok(explorerLinks("DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263", "token")[1].href.includes("/token/"));

const mint = pickMint(
  {
    data: [
      { attributes: { name: "BONK / SOL", reserve_in_usd: "10" }, relationships: { base_token: { data: { id: "solana_AAA" } }, dex: { data: { id: "raydium" } } } },
      { attributes: { name: "BONK / USDC", reserve_in_usd: "99" }, relationships: { base_token: { data: { id: "solana_BBB" } }, dex: { data: { id: "orca" } } } },
    ],
    included: [
      { type: "token", id: "solana_AAA", attributes: { address: "AAA", symbol: "BONK" } },
      { type: "token", id: "solana_BBB", attributes: { address: "BBB", symbol: "BONK" } },
    ],
  },
  "bonk",
);
assert.equal(mint, "BBB");
assert.equal(
  pickMint(
    {
      data: [
        { attributes: { name: "BONK / SOL", reserve_in_usd: "10", volume_usd: { h24: "1" } }, relationships: { base_token: { data: { id: "solana_AAA" } }, dex: { data: { id: "raydium" } } } },
        { attributes: { name: "BONK / USDC", reserve_in_usd: "99", volume_usd: { h24: "1" } }, relationships: { base_token: { data: { id: "solana_BBB" } }, dex: { data: { id: "orca" } } } },
      ],
      included: [
        { type: "token", id: "solana_AAA", attributes: { address: "AAA", symbol: "BONK", coingecko_coin_id: "bonk" } },
        { type: "token", id: "solana_BBB", attributes: { address: "BBB", symbol: "BONK" } },
      ],
    },
    "BONK",
  ),
  "AAA",
);
assert.deepEqual(
  peersFrom(
    {
      data: [
        { attributes: { name: "BAD / SOL", reserve_in_usd: "3000000000", price_change_percentage: { h24: "-99.99" } }, relationships: { base_token: { data: { id: "solana_BAD" } }, dex: { data: { id: "x" } } } },
        { attributes: { name: "OK / SOL", reserve_in_usd: "1000", market_cap_usd: "5000", price_change_percentage: { h24: "-2" } }, relationships: { base_token: { data: { id: "solana_OK" } }, dex: { data: { id: "x" } } } },
      ],
      included: [
        { type: "token", id: "solana_BAD", attributes: { address: "BAD", symbol: "BAD" } },
        { type: "token", id: "solana_OK", attributes: { address: "OK", symbol: "OK" } },
      ],
    },
    "SELF",
  ).map((peer) => peer.symbol),
  ["OK"],
);

const candles: Candle[] = [
  { t: 1_700_000_000, o: 1, h: 1, l: 1, c: 1, v: 1 },
  { t: 1_700_000_000 + 7 * 86400, o: 1, h: 2, l: 1, c: 1.5, v: 9 },
];
const week = changeFromCandles(candles);
assert.equal(week && Math.round(week.pct), 50);

function tool(data: unknown, endpoint = "/x"): ToolResult {
  return { data, meta: { endpoint, fetchedAt: "2026-12-03T00:00:00Z", latencyMs: 5, status: data ? 200 : 404 }, error: data ? undefined : "missing" };
}
const empty = tool(null);
const memo = buildMemo({
  query: "BONK",
  mint: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
  forceMove: false,
  info: tool({
    data: { attributes: { name: "Bonk", symbol: "BONK", gt_score: 80, mint_authority: "no", freeze_authority: "no", is_honeypot: "unknown", holders: { count: 1000, distribution_percentage: { top_10: "10" }, last_updated: "2026-12-01T00:00:00Z" }, categories: ["Meme"] } },
  }, "/info"),
  token: tool({ data: { attributes: { price_usd: "1.25", total_reserve_in_usd: "50000", volume_usd: { h24: "9000" }, market_cap_usd: "100000", fdv_usd: "110000" } } }, "/token"),
  pools: tool({
    data: [{ attributes: { address: "POOL", name: "BONK / SOL", reserve_in_usd: "40000", pool_created_at: "2024-01-01T00:00:00Z", price_change_percentage: { h24: "1.5" }, volume_usd: { h24: "8000" }, transactions: { h24: { buys: 4, sells: 3 } } }, relationships: { base_token: { data: { id: "solana_DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263" } }, dex: { data: { id: "raydium" } } } }],
    included: [{ type: "dex", id: "raydium", attributes: { name: "Raydium" } }],
  }, "/pools"),
  holders: tool({ data: { attributes: { last_updated_at: "2026-12-01T00:00:00Z", holders: [{ address: "WALLET", label: null, percentage: "2" }] } } }, "/holders"),
  ohlcv: tool({ data: { attributes: { ohlcv_list: [[1700000000, 1, 1, 1, 1, 10], [1700604800, 1, 1.2, 0.9, 1.1, 12]] } } }, "/ohlcv"),
  trades: tool({ data: [{ attributes: { kind: "buy", volume_in_usd: "10" } }, { attributes: { kind: "sell", volume_in_usd: "4" } }] }, "/trades"),
  trending: tool({ data: [] }, "/trending"),
  peers: tool({ data: [] }, "/peers"),
  insights: null,
  tools: [],
});
assert.equal(memo.decision, "INSUFFICIENT DATA");
assert.notEqual(memo.risk.level, "Low");
assert.ok(memo.confidence.fields.some((field) => field.field === "Honeypot flag" && field.state === "missing"));
assert.equal(riskFrom("FAIL", ["honeypot"]), "Critical");
assert.equal(riskFrom("CAUTION", ["mint_authority_active"]), "Medium");
assert.equal(riskFrom("CAUTION", ["mint_authority_active", "liquidity_below_10k"]), "High");
const fresh = [
  { field: "Mint authority", present: true },
  { field: "Freeze authority", present: true },
  { field: "Honeypot flag", present: true },
  { field: "Top 10 holders", present: true },
  { field: "Liquidity", present: true },
  { field: "Price", present: true },
  { field: "Pools", present: true },
  { field: "Daily candles", present: true },
];
assert.equal(confidenceFrom(fresh).level, "High");
assert.notEqual(confidenceFrom(fresh.map((row) => row.field === "Top 10 holders" ? { ...row, present: false } : row)).level, "High");
assert.equal(confidenceFrom([{ field: "Top 10 holders", present: true, stale: true }]).fields[0].state, "stale");
assert.equal(
  keepGroundedFacts(
    [{ key: "price", label: "Price", display: "1.25" }],
    JSON.stringify([{ text: "Price is 1.25.", fact: "price" }, { text: "The team is audited.", fact: "price" }, { text: "Price is 9.", fact: "price" }]),
  ),
  "Price is 1.25.",
);
assert.deepEqual(rankHoldings([{ value: null }, { value: 0.2 }, { value: 5 }, { value: 2 }]).map((row) => row.value), [5, 2]);

function snap(over: Partial<Snapshot> = {}): Snapshot {
  return { mint: "M", symbol: "T", at: "2026-12-04T00:00:00Z", liquidity_usd: 82_000, top10_pct: 30, mintActive: false, freezeActive: false, pools: [], sellShare: 0.4, cites: {}, ...over };
}
const rules = defaultRules();
assert.equal(watchHits(null, snap(), rules).length, 0);
assert.equal(watchHits(snap(), snap({ liquidity_usd: null }), rules).length, 0);
assert.equal(watchHits(snap(), snap({ liquidity_usd: 54_000 }), rules)[0].rule, "liquidity_drop");
assert.equal(watchHits(snap({ mintActive: null }), snap({ mintActive: true }), rules).length, 0);
assert.equal(watchHits(snap(), snap({ mintActive: true }), rules)[0].rule, "mint");
assert.equal(watchHits(snap(), snap({ top10_pct: 47 }), rules)[0].rule, "top10");
assert.equal(watchHits(snap({ top10_pct: 45 }), snap({ top10_pct: 55 }), rules).length, 0);
for (const section of [...memo.sections, { lines: memo.move.bullets }]) {
  for (const row of section.lines) if (/\d/.test(row.text)) assert.ok(row.cites.length > 0, row.text);
}
assert.equal(buildMemo({ query: "x", mint: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263", forceMove: true, info: empty, token: empty, pools: empty, holders: empty, ohlcv: empty, trades: empty, trending: empty, peers: empty, insights: null, tools: [] }).decision, "INSUFFICIENT DATA");

console.log("rules ok");
