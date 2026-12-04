import { runCheck } from "@/lib/check";
import { sendTelegram } from "@/lib/telegram";
import { clampRules, snapshotFrom, watchHits } from "@/lib/watch";
import type { Cite, Line, Snapshot, WatchRules } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const TITLES: Record<string, string> = {
  liquidity_drop: "Liquidity drop",
  top10: "Holder concentration",
  mint: "Mint authority",
  freeze: "Freeze authority",
  new_pool: "New pool",
  sell_pressure: "Sell pressure",
};

function baseUrl(req: Request) {
  const configured = (process.env.BASE_URL || "").trim().replace(/\/$/, "");
  if (configured) return configured;
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "";
  return host ? `https://${host}` : "";
}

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

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const items = Array.isArray(body.items) ? body.items.slice(0, 8) : [];
  const chatId = String(body.chatId || "");
  const base = baseUrl(req);
  let telegram: "sent" | "skipped" | "failed" = "skipped";
  const out = [];

  for (let index = 0; index < items.length; index++) {
    const item = items[index] || {};
    const query = String(item.query || "").trim();
    const rules: WatchRules = clampRules(item.rules);
    const previous = item.snapshot && item.snapshot.mint ? (item.snapshot as Snapshot) : null;
    if (!query) {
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
        const text = [
          `Token Alert – ${result.risk.level} risk`,
          result.symbol,
          ...hits.map((hit) => hit.text),
          `Confidence: ${result.confidence.level}. ${result.confidence.note}`,
          `Memo: ${base}/app?q=${encodeURIComponent(result.mint)}`,
          "Powered by CoinGecko API",
          "Informational only. Not financial advice.",
        ].join("\n");
        const sent = await sendTelegram(chatId, text);
        if (sent !== "skipped") telegram = sent;
      }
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
      out.push({ query, error: error instanceof Error ? error.message : "Check failed.", snapshot: previous, alerts: [], sources: [] });
    }
  }

  return Response.json({ telegram, items: out });
}
