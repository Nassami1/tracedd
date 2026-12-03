import { getHolders, getInsights, getOhlcv, getPools, getTokenData, getTokenInfo, getTrades, getTrending, searchPools } from "./coingecko";
import { buildMemo } from "./memo";
import { asObj, classifyInput, pickMint } from "./parse";
import { loadReplay } from "./replay";
import type { CheckResult, ToolEvent, ToolResult } from "./types";

async function tracked(name: string, run: () => Promise<ToolResult>, onTool?: (tool: ToolEvent) => void) {
  const result = await run();
  onTool?.({
    name,
    endpoint: result.meta.endpoint,
    latencyMs: result.meta.latencyMs,
    ok: !result.error && result.meta.status >= 200 && result.meta.status < 300,
    error: result.error,
  });
  return result;
}

export async function runCheck(query: string, onTool?: (tool: ToolEvent) => void, forceMove = false): Promise<CheckResult> {
  const kind = classifyInput(query);
  if (kind === "bad") throw new Error("That does not look like a Solana address or ticker.");
  if (process.env.DEMO_MODE === "replay") {
    const hit = loadReplay(query);
    if (!hit) throw new Error("Replay mode only has the saved demo tokens. Try BONK or the Wojak mint.");
    for (const tool of hit.tools) onTool?.(tool);
    return { ...hit, move: forceMove ? { ...hit.move, triggered: true } : hit.move };
  }

  let mint = query.trim();
  const tools: ToolEvent[] = [];
  const hear = (tool: ToolEvent) => {
    tools.push(tool);
    onTool?.(tool);
  };
  if (kind === "ticker") {
    const found = await tracked("Search", () => searchPools(mint), hear);
    const picked = found.data ? pickMint(found.data, mint) : null;
    if (!picked) throw new Error(found.error || `No Solana token found for ${mint}.`);
    mint = picked;
  }

  const [info, token, pools, holders, ohlcv, trades, trending] = await Promise.all([
    tracked("Token Info", () => getTokenInfo(mint), hear),
    tracked("Token Data", () => getTokenData(mint), hear),
    tracked("Top Pools", () => getPools(mint), hear),
    tracked("Top Holders", () => getHolders(mint), hear),
    tracked("OHLCV", () => getOhlcv(mint), hear),
    tracked("Trades", () => getTrades(mint), hear),
    tracked("Trending", () => getTrending(), hear),
  ]);

  const infoA = asObj(asObj(asObj(info.data).data).attributes);
  const dataA = asObj(asObj(asObj(token.data).data).attributes);
  const category = Array.isArray(infoA.categories) ? String(infoA.categories[0] || "") : "";
  const coinId = String(infoA.coingecko_coin_id || dataA.coingecko_coin_id || "");
  const [peers, insights] = await Promise.all([
    category ? tracked("Peers", () => searchPools(category), hear) : Promise.resolve({ data: null, error: "No category on this token.", meta: { endpoint: "/onchain/search/pools", fetchedAt: new Date().toISOString(), latencyMs: 0, status: 0 } } satisfies ToolResult),
    coinId ? tracked("Insights", () => getInsights(coinId), hear) : Promise.resolve(null),
  ]);
  if (!info.data && !token.data && !pools.data) {
    throw new Error(info.error || token.error || pools.error || "CoinGecko could not load this token.");
  }
  return buildMemo({ query, mint, forceMove, info, token, pools, holders, ohlcv, trades, trending, peers, insights, tools });
}
