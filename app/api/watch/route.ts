import { loadWatch, saveWatch } from "@/lib/watch-store";
import { runWatchItems } from "@/lib/watch-run";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function baseUrl(req: Request) {
  const configured = (process.env.BASE_URL || "").trim().replace(/\/$/, "");
  if (configured) return configured;
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "";
  return host ? `https://${host}` : "";
}

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id") || "";
  if (!id) return Response.json({ error: "Missing id." }, { status: 400 });
  return Response.json({ watch: await loadWatch(id) });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const id = String(body.id || "").trim();
  const chatId = String(body.chatId || "");
  const items = Array.isArray(body.items) ? body.items.slice(0, 8) : [];
  if (!id) return Response.json({ error: "Missing watch id." }, { status: 400 });
  const ran = await runWatchItems(items, chatId, baseUrl(req));
  const persisted = await saveWatch({ id, chatId, items: ran.nextItems, updatedAt: new Date().toISOString() });
  return Response.json({ telegram: ran.telegram, items: ran.items, persisted });
}
