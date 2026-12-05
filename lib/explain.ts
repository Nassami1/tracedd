const BASE = () => (process.env.LLM_BASE_URL || "https://router.bynara.id/v1").replace(/\/$/, "");
const MODEL = () => process.env.LLM_MODEL || "deepseek-v4.1-flash";

function numbersIn(text: string): Set<string> {
  return new Set((text.match(/\d[\d,.]*/g) || []).map((n) => n.replace(/[.,]+$/, "")));
}

export type ExplainFact = { key: string; label: string; display: string };

/** Keep a sentence only when it names a supplied fact and uses no number outside that fact. */
export function keepGroundedFacts(facts: ExplainFact[], output: string): string {
  let rows: { text?: string; fact?: string }[] = [];
  try {
    const start = output.indexOf("[");
    const end = output.lastIndexOf("]");
    rows = JSON.parse(start >= 0 ? output.slice(start, end + 1) : output);
  } catch {
    return "The memo already states the facts.";
  }
  if (!Array.isArray(rows)) return "The memo already states the facts.";
  const byKey = new Map(facts.map((fact) => [fact.key, fact]));
  const kept: string[] = [];
  for (const row of rows) {
    const fact = row.fact ? byKey.get(row.fact) : undefined;
    const text = String(row.text || "").trim();
    if (!fact || !text) continue;
    const allowed = numbersIn(`${fact.label} ${fact.display}`);
    const nums = (text.match(/\d[\d,.]*/g) || []).map((n) => n.replace(/[.,]+$/, ""));
    if (!nums.every((n) => allowed.has(n))) continue;
    const words = `${fact.label} ${fact.display}`.toLowerCase().match(/[a-z]{4,}/g) || [];
    if (!words.some((word) => text.toLowerCase().includes(word))) continue;
    kept.push(text);
  }
  return kept.join(" ") || "The memo already states the facts.";
}

export async function explainMemo(facts: ExplainFact[]): Promise<string> {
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
          content: "Reply with a JSON array only. Each item is {\"text\":\"one sentence\",\"fact\":\"fact key\"}. Use only the given fact keys. Do not add a number or a claim that is not in that fact.",
        },
        { role: "user", content: JSON.stringify(facts).slice(0, 6000) },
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
  return keepGroundedFacts(facts, text);
}
