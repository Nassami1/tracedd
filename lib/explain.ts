const BASE = () => (process.env.LLM_BASE_URL || "https://router.bynara.id/v1").replace(/\/$/, "");
const MODEL = () => process.env.LLM_MODEL || "deepseek-v4.1-flash";

function numbersIn(text: string): Set<string> {
  return new Set(text.match(/\d[\d,.]*/g) || []);
}

/** Drop any sentence that introduces a number the memo did not already contain. */
export function keepGrounded(memo: string, output: string): string {
  const allowed = numbersIn(memo);
  const kept = output
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence && (sentence.match(/\d[\d,.]*/g) || []).every((n) => allowed.has(n)));
  return kept.join(" ") || "The memo already states the facts.";
}

export async function explainMemo(memo: string): Promise<string> {
  const key = process.env.LLM_API_KEY || "";
  if (!key) throw new Error("LLM_API_KEY is not set.");
  const res = await fetch(`${BASE()}/chat/completions`, {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({
      model: MODEL(),
      temperature: 0,
      max_tokens: 280,
      messages: [
        {
          role: "system",
          content: "Comment only on the memo. Do not add a number, price, percentage, date, or address that is not already written in the memo. Two short sentences.",
        },
        { role: "user", content: memo.slice(0, 6000) },
      ],
    }),
    signal: AbortSignal.timeout(20_000),
  });
  const raw = await res.text();
  if (!res.ok) {
    const safe = raw.split(key).join("[redacted]").slice(0, 180);
    throw new Error(safe || `Model returned ${res.status}.`);
  }
  const data = JSON.parse(raw) as { choices?: { message?: { content?: string } }[] };
  const text = data.choices?.[0]?.message?.content || "";
  return keepGrounded(memo, text);
}
