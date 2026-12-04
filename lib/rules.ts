import type { Confidence, Decision, QuoteVerdict, RiskLevel } from "./types";

export const LIQUIDITY_FLOOR_USD = 10_000;
export const TOP10_FLOOR_PCT = 50;
export const MOVE_PCT = 10;
export const QUOTE_FLAG_BPS = 100;
export const QUOTE_BLOCK_BPS = 300;

export type Flags = {
  honeypot: boolean;
  mintActive: boolean;
  freezeActive: boolean;
  lowLiq: boolean;
  top10High: boolean;
};

/** FAIL if honeypot, or mint + thin liquidity + concentrated top 10. Any single core flag is CAUTION. */
export function decide(flags: Flags): { decision: Decision; reasons: string[] } {
  const reasons: string[] = [];
  if (flags.honeypot) reasons.push("honeypot");
  if (flags.mintActive) reasons.push("mint_authority_active");
  if (flags.freezeActive) reasons.push("freeze_authority_active");
  if (flags.lowLiq) reasons.push("liquidity_below_10k");
  if (flags.top10High) reasons.push("top10_above_50pct");
  const core = ["mint_authority_active", "liquidity_below_10k", "top10_above_50pct"].filter((r) =>
    reasons.includes(r),
  ).length;
  if (flags.honeypot || core === 3) return { decision: "FAIL", reasons };
  if (core > 0 || flags.freezeActive) return { decision: "CAUTION", reasons };
  return { decision: "PASS", reasons };
}

/** Critical is FAIL. Two or more live flags on a CAUTION is High. One flag is Medium. PASS is Low. */
export function riskFrom(decision: Decision, reasons: string[]): RiskLevel {
  if (decision === "FAIL") return "Critical";
  if (decision === "PASS") return "Low";
  const live = reasons.filter((reason) => reason !== "insufficient_data").length;
  return live >= 2 ? "High" : "Medium";
}

const CONFIDENCE_GAP: Record<"security" | "holders" | "liquidity" | "ohlcv" | "pools", string> = {
  security: "security info is missing",
  holders: "holder data is missing",
  liquidity: "liquidity is missing",
  ohlcv: "price history is missing",
  pools: "pool data is missing",
};

export function isStale(iso: string | undefined, now = Date.now()): boolean {
  const t = iso ? Date.parse(iso) : NaN;
  if (!Number.isFinite(t)) return true;
  return now - t > 6 * 60 * 60 * 1000;
}

/** Each present key field is 20 points. Stale data costs 20. High is a full fresh set. */
export function confidenceFrom(input: {
  security: boolean;
  holders: boolean;
  liquidity: boolean;
  ohlcv: boolean;
  pools: boolean;
  stale: boolean;
}): Confidence {
  const keys = ["security", "holders", "liquidity", "ohlcv", "pools"] as const;
  const present = keys.filter((key) => input[key]).length;
  const pct = Math.max(0, present * 20 - (input.stale ? 20 : 0));
  const missing = keys.filter((key) => !input[key]).map((key) => CONFIDENCE_GAP[key]);
  if (input.stale) missing.push("the source data is stale");
  const level = pct >= 100 ? "High" : pct >= 60 ? "Medium" : "Low";
  const note = missing.length
    ? `Confidence is ${level.toLowerCase()} because ${missing.join(", ")}.`
    : "Confidence is high because the key fields are present.";
  return { level, pct, missing, note };
}

export function quoteGap(market: number, quoted: number): { gap_bps: number; verdict: QuoteVerdict } {
  const gap_bps = Math.round((Math.abs(quoted - market) / market) * 10_000);
  const verdict: QuoteVerdict = gap_bps > QUOTE_BLOCK_BPS ? "BLOCK" : gap_bps > QUOTE_FLAG_BPS ? "FLAG" : "OK";
  return { gap_bps, verdict };
}

export function stripUncited<T extends { text: string; cites: string[] }>(lines: T[], known: Set<string>): T[] {
  return lines.filter((line) => {
    const cited = line.cites.filter((id) => known.has(id));
    line.cites = cited;
    if (/\d/.test(line.text) && cited.length === 0) return false;
    return true;
  });
}

export const REASON_LABEL: Record<string, string> = {
  honeypot: "Honeypot flag",
  mint_authority_active: "Mint authority is on",
  freeze_authority_active: "Freeze authority is on",
  liquidity_below_10k: "Liquidity is thin",
  top10_above_50pct: "Holders are concentrated",
  insufficient_data: "Not enough data",
};
