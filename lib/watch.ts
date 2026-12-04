import { fmtPlainPct, fmtUsd } from "./format";
import type { CheckResult, Snapshot, WatchHit, WatchRules } from "./types";

export function defaultRules(): WatchRules {
  return {
    liquidityDrop: true,
    liquidityDropPct: 30,
    top10: true,
    top10Pct: 40,
    mintEnabled: true,
    freezeEnabled: true,
    newPool: true,
    sellPressure: true,
  };
}

export function clampRules(input: Partial<WatchRules> | undefined): WatchRules {
  const base = defaultRules();
  if (!input) return base;
  const pct = (value: unknown, fallback: number) => {
    const n = Number(value);
    return Number.isFinite(n) ? Math.min(99, Math.max(1, n)) : fallback;
  };
  return {
    liquidityDrop: input.liquidityDrop !== false,
    liquidityDropPct: pct(input.liquidityDropPct, base.liquidityDropPct),
    top10: input.top10 !== false,
    top10Pct: pct(input.top10Pct, base.top10Pct),
    mintEnabled: input.mintEnabled !== false,
    freezeEnabled: input.freezeEnabled !== false,
    newPool: input.newPool !== false,
    sellPressure: input.sellPressure !== false,
  };
}

function flag(display: string | undefined): boolean | null {
  if (display === "active") return true;
  if (display === "revoked") return false;
  return null;
}

export function snapshotFrom(result: CheckResult): Snapshot {
  if (result.snapshot?.mint) return { ...result.snapshot, at: new Date().toISOString() };
  const fact = (key: string) => result.facts.find((item) => item.key === key);
  const cite = (key: string) => {
    const id = fact(key)?.cite;
    const source = id ? result.sources.find((item) => item.id === id) : undefined;
    return source ? { endpoint: source.endpoint, fetchedAt: source.fetchedAt } : undefined;
  };
  return {
    mint: result.mint,
    symbol: result.symbol,
    at: new Date().toISOString(),
    liquidity_usd: result.metrics?.liquidity_usd ?? null,
    top10_pct: result.metrics?.top10_pct ?? null,
    mintActive: flag(fact("mint")?.display),
    freezeActive: flag(fact("freeze")?.display),
    pools: [],
    sellShare: null,
    cites: { liquidity: cite("liquidity"), top10: cite("top10"), mint: cite("mint"), freeze: cite("freeze") },
  };
}

/** First snapshot stores a baseline and alerts nothing. Missing numbers never count as zero. */
export function watchHits(prev: Snapshot | null, next: Snapshot, rules: WatchRules): WatchHit[] {
  if (!prev) return [];
  const hits: WatchHit[] = [];
  if (rules.liquidityDrop && prev.liquidity_usd != null && next.liquidity_usd != null && prev.liquidity_usd > 0) {
    const drop = ((prev.liquidity_usd - next.liquidity_usd) / prev.liquidity_usd) * 100;
    if (drop >= rules.liquidityDropPct) {
      hits.push({
        rule: "liquidity_drop",
        fields: ["liquidity"],
        text: `Liquidity decreased ${drop.toFixed(0)}%. Previous: ${fmtUsd(prev.liquidity_usd)}. Current: ${fmtUsd(next.liquidity_usd)}.`,
      });
    }
  }
  if (rules.top10 && prev.top10_pct != null && next.top10_pct != null && prev.top10_pct <= rules.top10Pct && next.top10_pct > rules.top10Pct) {
    hits.push({
      rule: "top10",
      fields: ["top10"],
      text: `Top 10 concentration crossed ${rules.top10Pct}%. Previous: ${fmtPlainPct(prev.top10_pct)}. Current: ${fmtPlainPct(next.top10_pct)}.`,
    });
  }
  if (rules.mintEnabled && prev.mintActive === false && next.mintActive === true) {
    hits.push({ rule: "mint", fields: ["mint"], text: "Mint authority became enabled." });
  }
  if (rules.freezeEnabled && prev.freezeActive === false && next.freezeActive === true) {
    hits.push({ rule: "freeze", fields: ["freeze"], text: "Freeze authority became enabled." });
  }
  if (rules.newPool) {
    const known = new Set(prev.pools.map((pool) => pool.address));
    const fresh = next.pools.find((pool) => pool.address && !known.has(pool.address) && pool.volume24h != null && pool.volume24h >= 10_000);
    if (fresh && fresh.volume24h != null) {
      hits.push({
        rule: "new_pool",
        fields: ["pools"],
        text: `A pool ${fresh.address} is new since the last check and its daily volume is ${fmtUsd(fresh.volume24h)}.`,
      });
    }
  }
  if (rules.sellPressure && prev.sellShare != null && next.sellShare != null && next.sellShare - prev.sellShare >= 0.2 && next.sellShare >= 0.6) {
    hits.push({
      rule: "sell_pressure",
      fields: ["trades"],
      text: `Sell share of the returned trades rose from ${fmtPlainPct(prev.sellShare * 100)} to ${fmtPlainPct(next.sellShare * 100)}.`,
    });
  }
  return hits;
}
