/**
 * TraceDD Telegram webhook for Cloudflare Workers.
 *
 * This file is standalone and does not change the existing Next.js app
 * or the long-polling bot in `telegram/bot.ts`.
 *
 * How it works:
 * 1. Deploy the Next.js app to Vercel and set APP_BASE_URL to its URL.
 * 2. Deploy this Worker to Cloudflare Workers.
 * 3. Point Telegram at POST /telegram/webhook with setWebhook.
 *
 * Required Worker secrets:
 * - TELEGRAM_BOT_TOKEN
 * - TELEGRAM_WEBHOOK_SECRET (optional but recommended)
 *
 * Vars (wrangler.toml):
 * - APP_BASE_URL, e.g. https://tracedd.vercel.app
 * - BRAND_NAME, e.g. TraceDD
 */

type Env = {
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_WEBHOOK_SECRET?: string;
  APP_BASE_URL?: string;
  BRAND_NAME?: string;
};

type TelegramUpdate = {
  update_id?: number;
  message?: {
    message_id?: number;
    chat?: { id?: number };
    text?: string;
  };
};

type CheckApiResult = {
  query?: string;
  mint?: string;
  name?: string;
  symbol?: string;
  decision?: string;
  reasons?: string[];
  thin?: boolean;
  facts?: Array<{ key?: string; label?: string; display?: string }>;
  sections?: Array<{ lines?: Array<{ text?: string }> }>;
  error?: string;
};

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

function factText(result: CheckApiResult, key: string): string {
  const found = (result.facts || []).find((f) => f.key === key);
  return found?.display || "data unavailable";
}

function formatReply(result: CheckApiResult, brand: string, baseUrl: string): string {
  const risk = (result.sections || [])
    .slice(0, 3)
    .map((s) => s.lines?.[0]?.text)
    .filter((t): t is string => !!t);
  const lines = [
    `${brand} ${result.symbol || ""}`.trim(),
    `Decision: ${result.decision || "unknown"}`,
    ...risk.map((t) => `- ${t}`),
    result.thin ? "Thin data: treat this as incomplete." : "",
    `Price ${factText(result, "price")}`,
    `Liquidity ${factText(result, "liquidity")}`,
    `Top 10 ${factText(result, "top10")}`,
    result.mint ? `Memo: ${baseUrl}/app?q=${encodeURIComponent(result.mint)}` : "",
    "Powered by CoinGecko API",
    "Informational only. Not financial advice.",
  ].filter(Boolean);
  return lines.join("\n").slice(0, 3900);
}

async function sendMessage(token: string, chatId: number, text: string): Promise<void> {
  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
  });
}

async function handleUpdate(update: TelegramUpdate, env: Env): Promise<Response> {
  const token = env.TELEGRAM_BOT_TOKEN || "";
  if (!token) return json({ ok: false, error: "TELEGRAM_BOT_TOKEN is not set" }, 500);

  const brand = (env.BRAND_NAME || "TraceDD").trim() || "TraceDD";
  const baseUrl = (env.APP_BASE_URL || "").replace(/\/$/, "");
  if (!baseUrl) return json({ ok: false, error: "APP_BASE_URL is not set" }, 500);

  const message = update.message;
  const chatId = message?.chat?.id;
  const text = String(message?.text || "").trim();
  if (!chatId || !text) return json({ ok: true });

  if (text.startsWith("/start")) {
    await sendMessage(
      token,
      chatId,
      `${brand} checks a Solana token with the CoinGecko API and returns a decision you can open in the browser.\n\nExample: /check DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263\n\nYour chat id is ${chatId}. Paste it on the Watch page to receive alerts.\n\nInformational only. Not financial advice. Powered by CoinGecko API.`
    );
    return json({ ok: true });
  }

  const match = text.match(/^\/check(?:@\w+)?\s+(.+)$/);
  if (!match) return json({ ok: true });

  const query = match[1].trim();
  try {
    const res = await fetch(`${baseUrl}/api/check`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ q: query }),
    });
    const data = (await res.json().catch(() => ({}))) as CheckApiResult;
    if (!res.ok || data.error) {
      await sendMessage(token, chatId, String(data.error || "Check failed."));
      return json({ ok: true });
    }
    await sendMessage(token, chatId, formatReply(data, brand, baseUrl));
  } catch {
    await sendMessage(token, chatId, "Check failed. Please try again.");
  }
  return json({ ok: true });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === "GET" && (url.pathname === "/" || url.pathname === "/health")) {
      return json({ ok: true, service: "tracedd-telegram-webhook" });
    }

    if (url.pathname === "/telegram/webhook" && request.method === "POST") {
      const expected = (env.TELEGRAM_WEBHOOK_SECRET || "").trim();
      if (expected) {
        const got = request.headers.get("x-telegram-bot-api-secret-token") || "";
        if (got !== expected) return json({ ok: false, error: "bad secret" }, 401);
      }
      const update = (await request.json().catch(() => ({}))) as TelegramUpdate;
      return handleUpdate(update, env);
    }

    return json({ ok: false, error: "not found" }, 404);
  },
};
