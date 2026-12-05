import { listWatches, saveWatch } from "@/lib/watch-store";
import { runWatchItems } from "@/lib/watch-run";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  const secret = (process.env.CRON_SECRET || "").trim();
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }
  const base = (process.env.BASE_URL || "").replace(/\/$/, "");
  const watches = await listWatches();
  let budget = 24;
  const ran = [];
  for (const watch of watches) {
    if (budget <= 0) break;
    const result = await runWatchItems(watch.items, watch.chatId, base, budget);
    budget -= watch.items.length;
    await saveWatch({ ...watch, items: result.nextItems, updatedAt: new Date().toISOString() });
    ran.push({ id: watch.id, telegram: result.telegram, alerts: result.items.reduce((sum, item) => sum + (item.alerts?.length || 0), 0) });
  }
  return Response.json({ checked: ran });
}
