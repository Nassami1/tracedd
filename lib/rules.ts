import type { Confidence, Decision, QuoteVerdict, RiskLevel } from "./types";

export const LIQUIDITY_FLOOR_USD = 10_000;
export const TOP10_FLOOR_PCT = 50;
export const MOVE_PCT = 10;
export const QUOTE_FLAG_BPS = 100;
export const QUOTE_BLOCK_BPS = 300;

export type Flags = {
  honeypot: boolean | null;
  mintActive: boolean | null;
  freezeActive: boolean | null;
  lowLiq: boolean | null;
  top10High: boolean | null;
};

/** FAIL still wins when the danger is known. Unknown essential fields are INSUFFICIENT DATA, never PASS. */
export function decide(flags: Flags): { decision: Decision; reasons: string[] } {
  const reasons: string[] = [];
  if (flags.honeypot === true) reasons.push("honeypot");
  if (flags.mintActive === true) reasons.push("mint_authority_active");
  if (flags.freezeActive === true) reasons.push("freeze_authority_active");
  if (flags.lowLiq === true) reasons.push("liquidity_below_10k");
  if (flags.top10High === true) reasons.push("top10_above_50pct");
  const unknown: string[] = [];
  if (flags.honeypot == null) unknown.push("honeypot_unknown");
  if (flags.mintActive == null) unknown.push("mint_authority_unknown");
  if (flags.freezeActive == null) unknown.push("freeze_authority_unknown");
  if (flags.top10High == null) unknown.push("top10_unknown");
  const core = ["mint_authority_active", "liquidity_below_10k", "top10_above_50pct"].filter((r) =>
    reasons.includes(r),
  ).length;
  if (flags.honeypot === true || core === 3) return { decision: "FAIL", reasons };
  if (unknown.length) return { decision: "INSUFFICIENT DATA", reasons: [...reasons, ...unknown] };
  if (core > 0 || flags.freezeActive === true) return { decision: "CAUTION", reasons };
  return { decision: "PASS", reasons };
}

/** PASS is Low. INSUFFICIENT DATA is never Low. FAIL is Critical. */
export function riskFrom(decision: Decision, reasons: string[]): RiskLevel {
  if (decision === "FAIL") return "Critical";
  if (decision === "PASS") return "Low";
  const live = reasons.filter((reason) => !reason.endsWith("_unknown") && reason !== "insufficient_data").length;
  if (decision === "INSUFFICIENT DATA") return live >= 2 ? "High" : "Medium";
  return live >= 2 ? "High" : "Medium";
}

export function isStale(iso: string | undefined, now = Date.now()): boolean {
  const t = iso ? Date.parse(iso) : NaN;
  if (!Number.isFinite(t)) return true;
  return now - t > 6 * 60 * 60 * 1000;
}

/** Equal weight per field. A stale field counts half. High requires at least 90. */
export function confidenceFrom(rows: { field: string; present: boolean; stale?: boolean }[]): Confidence {
  const weight = rows.length ? 100 / rows.length : 0;
  let pct = 0;
  const fields: Confidence["fields"] = [];
  const missing: string[] = [];
  for (const row of rows) {
    if (!row.present) {
      fields.push({ field: row.field, state: "missing" });
      missing.push(`${row.field} is missing`);
    } else if (row.stale) {
      fields.push({ field: row.field, state: "stale" });
      pct += weight / 2;
      missing.push(`${row.field} is stale`);
    } else {
      fields.push({ field: row.field, state: "present" });
      pct += weight;
    }
  }
  pct = Math.round(pct);
  const level = pct >= 90 ? "High" : pct >= 55 ? "Medium" : "Low";
  const note = missing.length
    ? `Confidence is ${level.toLowerCase()} because ${missing.join(", ")}.`
    : "Confidence is high because the key fields are present and fresh.";
  return { level, pct, missing, note, fields };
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
  honeypot_unknown: "Honeypot flag is unknown",
  mint_authority_unknown: "Mint authority is unknown",
  freeze_authority_unknown: "Freeze authority is unknown",
  top10_unknown: "Top holder share is unknown",
};
