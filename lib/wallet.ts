import { getTokenData } from "./coingecko";
import { clip, fmtUsd } from "./format";
import { asObj, isSolanaAddress, num } from "./parse";
import { loadReplay } from "./replay";
import { runCheck } from "./check";
import type { CheckResult, Cite, Line, RiskLevel, WalletDigest, WalletHolding } from "./types";

const TOKEN = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
const TOKEN22 = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";
const SOL = "So11111111111111111111111111111111111111112";

type Balance = { mint: string; amount: string; ui: number; cite: string };

export function rankHoldings<T extends { value: number | null }>(rows: T[], limit = 4): T[] {
  return rows
    .filter((row) => row.value != null && row.value >= 1)
    .sort((a, b) => (b.value ?? 0) - (a.value ?? 0))
    .slice(0, limit);
}

function rpcUrl() {
  return process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com";
}

async function rpc(method: string, params: unknown[]) {
  const started = Date.now();
  const endpoint = `${rpcUrl()} ${method}`;
  const res = await fetch(rpcUrl(), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    signal: AbortSignal.timeout(15_000),
  });
  const json = await res.json().catch(() => null);
  const body = asObj(json);
  const error = body.error ? String(asObj(body.error).message || "RPC error") : res.ok ? undefined : `RPC returned ${res.status}.`;
  return { json, error, endpoint, latencyMs: Date.now() - started, status: res.status };
}

function cite(bag: Cite[], endpoint: string, label: string, display: string, snippet: unknown, fetchedAt: string, latencyMs: number): string {
  const id = `w${bag.length + 1}`;
  bag.push({ id, label, display, endpoint, fetchedAt, latencyMs, snippet: clip(snippet) });
  return id;
}

function prefix(result: CheckResult, mark: string): CheckResult {
  const map = new Map(result.sources.map((source) => [source.id, mark + source.id]));
  const fix = (line: Line): Line => ({ ...line, cites: line.cites.map((id) => map.get(id) || id) });
  return {
    ...result,
    sparkCite: result.sparkCite ? map.get(result.sparkCite) || result.sparkCite : null,
    sources: result.sources.map((source) => ({ ...source, id: map.get(source.id) || source.id })),
    sections: result.sections.map((section) => ({ ...section, lines: section.lines.map(fix) })),
    facts: result.facts.map((fact) => ({ ...fact, cite: fact.cite ? map.get(fact.cite) || fact.cite : null })),
    move: { ...result.move, bullets: result.move.bullets.map(fix) },
  };
}

function balancesFrom(payload: unknown): Balance[] {
  const rows = Array.isArray(asObj(asObj(payload).result).value) ? (asObj(asObj(payload).result).value as unknown[]) : [];
  const out: Balance[] = [];
  for (const row of rows) {
    const info = asObj(asObj(asObj(asObj(asObj(row).account).data).parsed).info);
    const amount = asObj(info.tokenAmount);
    const ui = num(amount.uiAmount);
    const mint = String(info.mint || "");
    if (!isSolanaAddress(mint) || ui == null || ui <= 0) continue;
    out.push({ mint, amount: String(amount.uiAmountString || ui), ui, cite: "" });
  }
  return out;
}

function merge(rows: Balance[]): Balance[] {
  const map = new Map<string, Balance>();
  for (const row of rows) {
    const prev = map.get(row.mint);
    if (!prev) map.set(row.mint, { ...row });
    else map.set(row.mint, { mint: row.mint, ui: prev.ui + row.ui, amount: String(prev.ui + row.ui), cite: prev.cite });
  }
  return [...map.values()];
}

function pack(address: string, checked: { balance: Balance; value: number | null; balanceCite: string; result: CheckResult }[], skipped: Balance[], sources: Cite[], errors: string[], found: number): WalletDigest {
  const counts: Record<RiskLevel, number> = { Low: 0, Medium: 0, High: 0, Critical: 0 };
  const holdings: WalletHolding[] = checked.map(({ balance, value, balanceCite, result }) => {
    counts[result.risk.level] += 1;
    const price = result.facts.find((fact) => fact.key === "price");
    const valueLine: Line = value == null || !price?.cite
      ? { text: "Value is unavailable.", cites: [] }
      : { text: `Value is ${fmtUsd(value)}.`, cites: [balanceCite, price.cite] };
    const lines: Line[] = [{ text: `Balance is ${balance.amount}.`, cites: [balanceCite] }];
    lines.push(...["change24h", "change7d", "liquidity", "top10"].flatMap((key) => {
      const fact = result.facts.find((item) => item.key === key);
      if (!fact) return [];
      const line = { text: `${fact.label} is ${fact.display}.`, cites: fact.cite ? [fact.cite] : [] };
      return /\d/.test(line.text) && line.cites.length === 0 ? [] : [line];
    }));
    return { mint: balance.mint, symbol: result.symbol, amount: balance.amount, value: valueLine, lines, result };
  });
  const priced = checked.filter((row) => row.value != null);
  const total = priced.length
    ? {
        text: `Checked holdings add up to ${fmtUsd(priced.reduce((sum, row) => sum + (row.value ?? 0), 0))}.`,
        cites: [...new Set(priced.flatMap((row) => [row.balanceCite, row.result.facts.find((fact) => fact.key === "price")?.cite].filter((id): id is string => !!id)))],
      }
    : null;
  const critical = holdings.filter((row) => row.result.risk.level === "Critical").map((row) => row.symbol);
  const mover = checked
    .filter((row) => row.result.metrics.change24h_pct != null)
    .sort((a, b) => Math.abs(b.result.metrics.change24h_pct ?? 0) - Math.abs(a.result.metrics.change24h_pct ?? 0))[0];
  const note = [
    `Data coverage: ${holdings.length} of ${found} assets fully checked.`,
    critical.length ? `${critical.join(", ")} ${critical.length === 1 ? "is" : "are"} Critical.` : "None of the checked holdings are Critical.",
    mover ? `${mover.result.symbol} is the largest daily move. The figure is on its card.` : "No checked holding returned a daily move.",
    skipped.length ? `${skipped.length} other balances were left unchecked.` : "",
  ].filter(Boolean).join(" ");
  return {
    address,
    empty: holdings.length === 0 && skipped.length === 0,
    note,
    total,
    counts,
    holdings,
    skipped: skipped.map((row) => ({ mint: row.mint, amount: row.amount })),
    sources,
    errors,
    coverage: { checked: holdings.length, found },
  };
}

export async function digestWallet(address: string): Promise<WalletDigest> {
  if (!isSolanaAddress(address)) throw new Error("That does not look like a Solana address.");
  if (process.env.DEMO_MODE === "replay") {
    const result = loadReplay("BONK");
    if (!result) throw new Error("Replay mode has no saved token to show.");
    const sources: Cite[] = [];
    const balanceCite = cite(sources, "replay://wallet", "Balance", "1000000", { mint: result.mint, amount: "1000000" }, new Date().toISOString(), 0);
    const tagged = prefix(result, "h0");
    sources.push(...tagged.sources);
    const value = result.metrics.price_usd == null ? null : result.metrics.price_usd * 1_000_000;
    return pack(address, [{ balance: { mint: result.mint, amount: "1000000", ui: 1_000_000, cite: balanceCite }, value, balanceCite, result: tagged }], [], sources, [], 1);
  }

  const sources: Cite[] = [];
  const fetchedAt = new Date().toISOString();
  const [spl, token22, sol] = await Promise.all([
    rpc("getTokenAccountsByOwner", [address, { programId: TOKEN }, { encoding: "jsonParsed" }]),
    rpc("getTokenAccountsByOwner", [address, { programId: TOKEN22 }, { encoding: "jsonParsed" }]),
    rpc("getBalance", [address]),
  ]);
  const errors = [spl.error && `SPL balances: ${spl.error}`, token22.error && `Token-2022 balances: ${token22.error}`, sol.error && `Native SOL: ${sol.error}`].filter((item): item is string => !!item);
  if (errors.length === 3) throw new Error(errors[0]);
  const splCite = spl.error ? "" : cite(sources, spl.endpoint, "SPL balances", "SPL", spl.json, fetchedAt, spl.latencyMs);
  const token22Cite = token22.error ? "" : cite(sources, token22.endpoint, "Token-2022 balances", "Token-2022", token22.json, fetchedAt, token22.latencyMs);
  const solCite = sol.error ? "" : cite(sources, sol.endpoint, "Native SOL", "SOL", sol.json, fetchedAt, sol.latencyMs);
  const rows = [
    ...(spl.error ? [] : balancesFrom(spl.json).map((row) => ({ ...row, cite: splCite }))),
    ...(token22.error ? [] : balancesFrom(token22.json).map((row) => ({ ...row, cite: token22Cite }))),
  ];
  const lamports = num(asObj(asObj(sol.json).result).value);
  if (!sol.error && lamports != null && lamports > 0) {
    rows.push({ mint: SOL, amount: String(lamports / 1e9), ui: lamports / 1e9, cite: solCite });
  }
  const merged = merge(rows);
  if (!merged.length) {
    return { address, empty: true, note: errors.length ? errors.join(" ") : "This address returned no token balance.", total: null, counts: { Low: 0, Medium: 0, High: 0, Critical: 0 }, holdings: [], skipped: [], sources, errors, coverage: { checked: 0, found: 0 } };
  }

  const priced: { balance: Balance; value: number | null }[] = [];
  for (const balance of merged.slice(0, 20)) {
    const data = await getTokenData(balance.mint);
    const price = data.data ? num(asObj(asObj(asObj(data.data).data).attributes).price_usd) : null;
    priced.push({ balance, value: price == null ? null : price * balance.ui });
  }
  const chosen = new Set(rankHoldings(priced, 8).map((row) => row.balance.mint));
  const skipped = merged.filter((row) => !chosen.has(row.mint));
  const checked = [];
  let index = 0;
  for (const row of priced) {
    if (!chosen.has(row.balance.mint)) continue;
    const result = prefix(await runCheck(row.balance.mint), `h${index}`);
    index += 1;
    sources.push(...result.sources);
    checked.push({ ...row, balanceCite: row.balance.cite, result });
  }
  return pack(address, checked, skipped, sources, errors, merged.length);
}
