import { clip } from "@/lib/format";
import { asArr, asObj, isSolanaAddress } from "@/lib/parse";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SOL = "So11111111111111111111111111111111111111112";

export async function GET(req: Request) {
  const mint = new URL(req.url).searchParams.get("mint") || "";
  if (!isSolanaAddress(mint) || mint === SOL) return Response.json({ error: "Need a token mint." }, { status: 400 });
  const endpoint = `https://lite-api.jup.ag/swap/v1/quote?inputMint=${SOL}&outputMint=${mint}&amount=1000000000&slippageBps=50`;
  const started = Date.now();
  const res = await fetch(endpoint, { signal: AbortSignal.timeout(15_000), cache: "no-store" });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json) return Response.json({ error: "Jupiter quote failed." }, { status: 502 });
  const body = asObj(json);
  const route = asArr(body.routePlan)
    .map((step) => String(asObj(asObj(step).swapInfo).label || ""))
    .filter(Boolean)
    .join(" → ");
  return Response.json({
    priceImpact: body.priceImpactPct == null ? "data unavailable" : String(body.priceImpactPct),
    slippageBps: body.slippageBps == null ? "data unavailable" : String(body.slippageBps),
    inAmount: body.inAmount == null ? "data unavailable" : String(body.inAmount),
    outAmount: body.outAmount == null ? "data unavailable" : String(body.outAmount),
    route: route || "data unavailable",
    endpoint,
    fetchedAt: new Date().toISOString(),
    latencyMs: Date.now() - started,
    snippet: clip(json),
  });
}
