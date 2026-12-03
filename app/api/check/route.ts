import { runCheck } from "@/lib/check";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const q = String(body.q || body.mint || "").trim();
  try {
    return Response.json(await runCheck(q, undefined, Boolean(body.move)));
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Check failed." }, { status: 400 });
  }
}
