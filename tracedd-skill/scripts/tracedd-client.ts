/**
 * Calls a running TraceDD server. The CoinGecko key stays on that server.
 * Usage: npx tsx tracedd-skill/scripts/tracedd-client.ts BONK
 */
const base = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");

async function main() {
  const q = process.argv[2] || "BONK";
  const res = await fetch(`${base}/api/check`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ q }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error || `Check failed (${res.status}).`);
  const gaps = (body.confidence?.fields || [])
    .filter((field: { state: string }) => field.state !== "present")
    .map((field: { field: string; state: string }) => `${field.field} ${field.state}`);
  console.log([
    `${body.symbol} ${body.decision}`,
    `Risk ${body.risk?.level}`,
    `Confidence ${body.confidence?.level} ${body.confidence?.pct}%`,
    gaps.length ? gaps.join(", ") : "Key fields present",
  ].join("\n"));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Check failed.");
  process.exit(1);
});
