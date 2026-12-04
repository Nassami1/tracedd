export async function sendTelegram(chatId: string, text: string): Promise<"sent" | "skipped" | "failed"> {
  const token = process.env.TELEGRAM_BOT_TOKEN || "";
  const id = chatId.trim();
  if (!token || !id) return "skipped";
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: id, text: text.slice(0, 3900), disable_web_page_preview: true }),
  });
  return res.ok ? "sent" : "failed";
}
