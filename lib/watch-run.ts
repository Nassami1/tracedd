import { runCheck } from "./check";
import { sendTelegram } from "./telegram";
import type { Cite, Line, Snapshot, WatchRules } from "./types";
import { clampRules, snapshotFrom, watchHits } from "./watch";
import type { StoredItem } from "./watch-store";

const TITLES: Record<string, string> = {
  liquidity_drop: "Liquidity drop",
  top10: "Holder concentration",
  mint: "Mint authority",
  freeze: "Freeze authority",
  new_pool: "New pool",
  sell_pressure: "Sell pressure",
};

function alertLines(hits: ReturnType<typeof watchHits>, snapshot: Snapshot, sources: Cite[], mark: string): Line[] {
  return hits.map((hit) => {
    const cites = hit.fields.flatMap((field) => {
      const saved = snapshot.cites[field];
      if (!saved) return [];
      const id = `${mark}${sources.length + 1}`;
      sources.push({
        id,
        label: TITLES[hit.rule] || hit.rule,
        display: hit.text,
        endpoint: saved.endpoint,
        fetchedAt: saved.fetchedAt,
        latencyMs: 0,
        snippet: "Figure from this check. Previous values are the saved snapshot.",
      });
      return [id];
    });
    return { text: hit.text, cites };
  });
}

export async function runWatchItems(items: StoredItem[], chatId: string, base: string, budget = 8) {
  let telegram: "sent" | "skipped" | "failed" = "skipped";
  const out = [];
  const nextItems: StoredItem[] = [];
  for (let index = 0; index < items.length; index++) {
    const item = items[index];
    const query = String(item?.query || (item as { q?: string }).q || "").trim();
    const rules: WatchRules = clampRules(item?.rules);
    const previous = item?.snapshot?.mint ? item.snapshot : null;
    if (index >= budget) {
      nextItems.push({ query, rules, snapshot: previous });
      out.push({ query, error: "Left for the next run so the API stays inside its limit.", snapshot: previous, alerts: [], sources: [] });
      continue;
    }
    if (!query) {
      nextItems.push({ query, rules, snapshot: previous });
      out.push({ query, error: "Missing token.", snapshot: previous, alerts: [], sources: [] });
      continue;
    }
    try {
      const result = await runCheck(query);
      const snapshot = snapshotFrom(result);
      const hits = watchHits(previous, snapshot, rules);
      const sources: Cite[] = [];
      const lines = alertLines(hits, snapshot, sources, `a${index}`);
      if (hits.length && chatId.trim()) {
        const sent = await sendTelegram(chatId, [
          `Token Alert – ${result.risk.level} risk`,
          result.symbol,
          ...hits.map((hit) => hit.text),
          `Confidence: ${result.confidence.level}. ${result.confidence.note}`,
          `Memo: ${base}/app?q=${encodeURIComponent(result.mint)}`,
          "Powered by CoinGecko API",
          "Informational only. Not financial advice.",
        ].join("\n"));
        if (sent !== "skipped") telegram = sent;
      }
      nextItems.push({ query, rules, snapshot });
      out.push({
        query,
        mint: result.mint,
        symbol: result.symbol,
        decision: result.decision,
        risk: result.risk,
        confidence: result.confidence,
        snapshot,
        alerts: lines.map((line, hitIndex) => ({ rule: TITLES[hits[hitIndex].rule], line })),
        sources,
      });
    } catch (error) {
      nextItems.push({ query, rules, snapshot: previous });
      out.push({ query, error: error instanceof Error ? error.message : "Check failed.", snapshot: previous, alerts: [], sources: [] });
    }
  }
  return { telegram, items: out, nextItems };
}
