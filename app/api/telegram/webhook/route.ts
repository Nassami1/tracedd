import { runCheck } from "@/lib/check";
import { telegramText } from "@/lib/memo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function baseUrlFrom(req: Request): string {
  const configured = (process.env.BASE_URL || "").trim().replace(/\/$/, "");
  if (configured) return configured;
  const forwardedHost = req.headers.get("x-forwarded-host") || "";
  const host = forwardedHost || req.headers.get("host") || process.env.VERCEL_URL || "";
  if (!host) return "";
  const proto = req.headers.get("x-forwarded-proto") || "https";
  return `${proto}://${host}`;
}

async function sendMessage(token: string, chatId: number, text: string): Promise<void> {
  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
  });
}

export async function GET() {
  return Response.json({ ok: true, service: "tracedd-telegram-webhook" });
}

export async function POST(req: Request) {
  const token = process.env.TELEGRAM_BOT_TOKEN || "";
  if (!token) return Response.json({ error: "TELEGRAM_BOT_TOKEN is not set" }, { status: 500 });

  const expected = (process.env.TELEGRAM_WEBHOOK_SECRET || "").trim();
  if (expected) {
    const got = req.headers.get("x-telegram-bot-api-secret-token") || "";
    if (got !== expected) return Response.json({ ok: false }, { status: 401 });
  }

  const update = await req.json().catch(() => ({}));
  const message = update?.message;
  const chatId = message?.chat?.id;
  const text = String(message?.text || "").trim();
  if (!chatId || !text) return Response.json({ ok: true });

  const brand = (process.env.BRAND_NAME || "TraceDD").trim() || "TraceDD";
  const base = baseUrlFrom(req);

  if (text.startsWith("/start")) {
    await sendMessage(
      token,
      chatId,
      `${brand} checks a Solana token with the CoinGecko API and returns a decision you can open in the browser.\n\nExample: /check DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263\n\nYour chat id is ${chatId}. Paste it on the Watch page to receive alerts.\n\nInformational only. Not financial advice. Powered by CoinGecko API.`
    );
    return Response.json({ ok: true });
  }

  const match = text.match(/^\/check(?:@\w+)?\s+(.+)$/);
  if (!match) return Response.json({ ok: true });

  try {
    const result = await runCheck(match[1].trim());
    await sendMessage(token, chatId, telegramText(result, base));
  } catch (error) {
    await sendMessage(token, chatId, error instanceof Error ? error.message : "Check failed.");
  }
  return Response.json({ ok: true });
}
