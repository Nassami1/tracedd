import { runCheck } from "@/lib/check";
import { buildCompare } from "@/lib/memo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const a = String(body.a || "").trim();
  const b = String(body.b || "").trim();
  try {
    const [left, right] = await Promise.all([runCheck(a), runCheck(b)]);
    return Response.json(buildCompare(left, right));
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Compare failed." }, { status: 400 });
  }
}
