import type { Decision, QuoteVerdict } from "./types";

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
