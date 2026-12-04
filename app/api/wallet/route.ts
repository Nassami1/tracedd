import { digestWallet } from "@/lib/wallet";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const address = String(body.address || "").trim();
  try {
    return Response.json(await digestWallet(address));
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Wallet check failed." }, { status: 400 });
  }
}
