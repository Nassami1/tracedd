import { explainMemo } from "@/lib/explain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const facts = Array.isArray(body.facts) ? body.facts : [];
  if (!facts.length) return Response.json({ error: "Nothing to explain." }, { status: 400 });
  try {
    return Response.json({ text: await explainMemo(facts) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Explanation failed.";
    return Response.json({ error: message }, { status: message.includes("not set") ? 503 : 502 });
  }
}
