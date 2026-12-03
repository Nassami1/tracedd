import { getTokenData } from "@/lib/coingecko";
import { clip, fmtUsd } from "@/lib/format";
import { asObj, classifyInput, num } from "@/lib/parse";
import { quoteGap } from "@/lib/rules";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const mint = String(body.mint || "").trim();
  const quoted = num(body.quotedPriceUsd);
  if (classifyInput(mint) !== "mint") return Response.json({ error: "Enter a Solana mint address." }, { status: 400 });
  if (quoted == null || quoted <= 0) return Response.json({ error: "Enter a quoted price above zero." }, { status: 400 });
  const token = await getTokenData(mint);
  const raw = asObj(asObj(asObj(token.data).data).attributes).price_usd;
  const market = num(raw);
  if (market == null || market <= 0) return Response.json({ error: token.error || "Market price unavailable." }, { status: 502 });
  const { gap_bps, verdict } = quoteGap(market, quoted);
  return Response.json({
    mint,
    market_price_usd: market,
    quoted_price_usd: quoted,
    gap_bps,
    verdict,
    marketDisplay: fmtUsd(market),
    quotedDisplay: fmtUsd(quoted),
    gapDisplay: `${gap_bps.toLocaleString("en-US")} bps`,
    source: {
      label: "Market price",
      display: fmtUsd(market),
      endpoint: token.meta.endpoint,
      fetchedAt: token.meta.fetchedAt,
      latencyMs: token.meta.latencyMs,
      snippet: clip({ price_usd: raw }),
    },
  });
}
