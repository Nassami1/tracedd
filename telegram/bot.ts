import { loadLocalEnv } from "../lib/env";
import { runCheck } from "../lib/check";
import { telegramText } from "../lib/memo";

loadLocalEnv();
const token = process.env.TELEGRAM_BOT_TOKEN;
const base = process.env.BASE_URL || "http://localhost:3000";
if (!token) {
  console.error("Set TELEGRAM_BOT_TOKEN in .env.local, then run npm run bot.");
  process.exit(1);
}

let offset = 0;
const brand = process.env.BRAND_NAME || "TraceDD";
console.log(`${brand} bot polling. Send /check <mint>.`);

async function send(chatId: number, text: string) {
  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
  });
}

async function poll() {
for (;;) {
  try {
  const res = await fetch(`https://api.telegram.org/bot${token}/getUpdates?timeout=25&offset=${offset}`);
  const body = await res.json();
  for (const update of body.result || []) {
    offset = update.update_id + 1;
    const message = update.message;
    const text = String(message?.text || "");
    const chatId = message?.chat?.id;
    if (!chatId) continue;
    if (text.startsWith("/start")) {
      await send(chatId, `${brand} checks a Solana token with the CoinGecko API and returns a decision you can open in the browser.\n\nExample: /check DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263\n\nYour chat id is ${chatId}. Paste it on the Watch page to receive alerts.\n\nInformational only. Not financial advice. Powered by CoinGecko API.`);
      continue;
    }
    const match = text.match(/^\/check(?:@\w+)?\s+(.+)$/);
    if (!match) continue;
    try {
      const result = await runCheck(match[1].trim());
      await send(chatId, telegramText(result, base));
    } catch (error) {
      await send(chatId, error instanceof Error ? error.message : "Check failed.");
    }
  }
  } catch {
    console.error("Telegram poll failed");
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
}
}

poll();
