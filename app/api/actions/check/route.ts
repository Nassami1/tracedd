import { runCheck } from "@/lib/check";
import { REASON_LABEL } from "@/lib/rules";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, Content-Encoding, Accept-Encoding",
  "Content-Type": "application/json",
};

function baseUrl(req: Request) {
  const configured = (process.env.BASE_URL || "").trim().replace(/\/$/, "");
  if (configured) return configured;
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "";
  return host ? `https://${host}` : "";
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: cors });
}

async function payload(mint: string, req: Request) {
  const base = baseUrl(req);
  if (!mint) {
    return {
      type: "action",
      icon: `${base}/logo.svg`,
      title: "TraceDD",
      description: "Check a Solana mint. The traffic light is calculated from CoinGecko onchain data.",
      label: "Check",
      links: {
        actions: [{
          type: "post",
          label: "Check",
          href: "/api/actions/check",
          parameters: [{ name: "mint", label: "Solana mint", required: true }],
        }],
      },
    };
  }
  const result = await runCheck(mint);
  const why = result.reasons.map((reason) => REASON_LABEL[reason] || reason).join(". ");
  return {
    type: "completed",
    icon: `${base}/logo.svg`,
    title: `${result.symbol} is ${result.decision}`,
    description: `${why || "No rule fired."} Cited memo: ${base}/app?q=${encodeURIComponent(result.mint)}`,
    label: result.decision,
  };
}

export async function GET(req: Request) {
  const mint = new URL(req.url).searchParams.get("mint") || "";
  try {
    return Response.json(await payload(mint, req), { headers: cors });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Check failed." }, { status: 400, headers: cors });
  }
}

export async function POST(req: Request) {
  const url = new URL(req.url);
  const body = await req.json().catch(() => ({}));
  const mint = String(url.searchParams.get("mint") || body?.data?.mint || body?.mint || "");
  try {
    return Response.json(await payload(mint.trim(), req), { headers: cors });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Check failed." }, { status: 400, headers: cors });
  }
}
