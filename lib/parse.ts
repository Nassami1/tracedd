export const SOL_MINT = "So11111111111111111111111111111111111111112";

export function num(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) return Number(value);
  return null;
}

export function asObj(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

export function asArr(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

export function idAddr(id: unknown): string {
  if (typeof id !== "string") return "";
  const i = id.indexOf("_");
  return i >= 0 ? id.slice(i + 1) : id;
}

/** null = unknown, false = revoked, true = an authority is still set. */
export function authorityOn(value: unknown): boolean | null {
  if (value == null || value === "") return null;
  const s = String(value).trim().toLowerCase();
  if (["no", "none", "disabled", "revoked", "false"].includes(s)) return false;
  if (s === "unknown") return null;
  return true;
}

/** null = unknown or missing. true and false are only the explicit values. */
export function honeypotFlag(value: unknown): boolean | null {
  if (value == null || value === "") return null;
  if (value === true) return true;
  if (value === false) return false;
  const s = String(value).trim().toLowerCase();
  if (["yes", "true"].includes(s)) return true;
  if (["no", "false"].includes(s)) return false;
  return null;
}

export function isSolanaAddress(value: string): boolean {
  return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value);
}

export function explorerLinks(address: string, kind: "token" | "account"): { label: string; href: string }[] {
  if (!isSolanaAddress(address)) return [];
  return [
    { label: "Explorer", href: `https://explorer.solana.com/address/${address}?cluster=mainnet-beta` },
    { label: "Solscan", href: kind === "token" ? `https://solscan.io/token/${address}` : `https://solscan.io/account/${address}` },
  ];
}

export function classifyInput(query: string): "mint" | "ticker" | "bad" {
  const s = query.trim();
  if (/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s)) return "mint";
  if (/^[A-Za-z0-9]{2,15}$/.test(s)) return "ticker";
  return "bad";
}

export type PoolRow = {
  address: string;
  name: string;
  dex: string;
  reserve: number | null;
  created: string | null;
  change24h: number | null;
  volume24h: number | null;
  buys: number | null;
  sells: number | null;
  tokenPrice: number | null;
  mcap: number | null;
  fdv: number | null;
  base: string;
};

export function poolsFrom(payload: unknown): PoolRow[] {
  const root = asObj(payload);
  const dexName = new Map<string, string>();
  for (const item of asArr(root.included)) {
    const o = asObj(item);
    if (o.type === "dex") dexName.set(String(o.id), String(asObj(o.attributes).name || o.id));
  }
  return asArr(root.data).map((item) => {
    const o = asObj(item);
    const attr = asObj(o.attributes);
    const rel = asObj(o.relationships);
    const dexId = String(asObj(asObj(rel.dex).data).id || "");
    const tx = asObj(asObj(attr.transactions).h24);
    return {
      address: String(attr.address || ""),
      name: String(attr.name || "pool"),
      dex: dexName.get(dexId) || dexId || "unknown DEX",
      reserve: num(attr.reserve_in_usd),
      created: attr.pool_created_at ? String(attr.pool_created_at) : null,
      change24h: num(asObj(attr.price_change_percentage).h24),
      volume24h: num(asObj(attr.volume_usd).h24),
      buys: num(tx.buys),
      sells: num(tx.sells),
      tokenPrice: num(attr.token_price_usd),
      mcap: num(attr.market_cap_usd),
      fdv: num(attr.fdv_usd),
      base: idAddr(asObj(asObj(rel.base_token).data).id),
    };
  });
}

function poolScore(pool: { reserve: number | null; volume24h: number | null }) {
  return (pool.reserve ?? 0) + (pool.volume24h ?? 0);
}

export function pickMint(payload: unknown, ticker: string): string | null {
  const root = asObj(payload);
  const want = ticker.trim().toUpperCase();
  const byAddr = new Map<string, boolean>();
  for (const item of asArr(root.included)) {
    const row = asObj(item);
    if (row.type !== "token") continue;
    const attr = asObj(row.attributes);
    if (String(attr.symbol || "").toUpperCase() !== want) continue;
    const addr = String(attr.address || "");
    if (!addr || addr === SOL_MINT) continue;
    byAddr.set(addr, Boolean(byAddr.get(addr)) || Boolean(String(attr.coingecko_coin_id || "")));
  }
  const pools = poolsFrom(payload);
  const unique = [...byAddr.keys()];
  if (unique.length === 1) return unique[0];
  if (unique.length > 1) {
    const preferred = unique.filter((addr) => byAddr.get(addr));
    const field = preferred.length ? preferred : unique;
    const best = (addr: string) => pools.filter((pool) => pool.base === addr).reduce((n, pool) => Math.max(n, poolScore(pool)), 0);
    return [...field].sort((a, b) => best(b) - best(a))[0];
  }
  const named = pools
    .filter((pool) => pool.name.split("/")[0]?.trim().toUpperCase() === want && pool.base && pool.base !== SOL_MINT)
    .sort((a, b) => poolScore(b) - poolScore(a));
  return named[0]?.base || null;
}

export type Peer = {
  address: string;
  symbol: string;
  name: string;
  mcap: number | null;
  liq: number | null;
  change24h: number | null;
};

export function peersFrom(payload: unknown, self: string): Peer[] {
  const root = asObj(payload);
  const tokens = new Map<string, Record<string, unknown>>();
  for (const item of asArr(root.included)) {
    const o = asObj(item);
    if (o.type === "token") tokens.set(String(o.id), asObj(o.attributes));
  }
  const best = new Map<string, Peer>();
  for (const pool of poolsFrom(payload)) {
    if (!pool.base || pool.base === self || pool.base === SOL_MINT) continue;
    const attr = tokens.get(`solana_${pool.base}`) || {};
    const peer: Peer = {
      address: pool.base,
      symbol: String(attr.symbol || pool.name.split("/")[0]?.trim() || "token"),
      name: String(attr.name || ""),
      mcap: pool.mcap,
      liq: pool.reserve,
      change24h: pool.change24h,
    };
    const prev = best.get(pool.base);
    if (!prev || (peer.liq ?? -1) > (prev.liq ?? -1)) best.set(pool.base, peer);
  }
  return [...best.values()]
    .filter((peer) => {
      // shortcut: category search returns broken pools; drop a 90%+ daily print or a null cap above $100M
      if (peer.change24h != null && Math.abs(peer.change24h) >= 90) return false;
      if (peer.mcap == null && (peer.liq ?? 0) > 100_000_000) return false;
      return true;
    })
    .sort((a, b) => (b.liq ?? 0) - (a.liq ?? 0))
    .slice(0, 3);
}

export function includesToken(payload: unknown, mint: string): boolean {
  const root = asObj(payload);
  for (const item of asArr(root.included)) {
    if (String(asObj(asObj(item).attributes).address || "") === mint) return true;
  }
  return poolsFrom(payload).some((pool) => pool.base === mint);
}

export type Candle = { t: number; o: number; h: number; l: number; c: number; v: number };

export function candlesFrom(payload: unknown): Candle[] {
  const list = asObj(asObj(asObj(payload).data).attributes).ohlcv_list;
  if (!Array.isArray(list)) return [];
  return list
    .map((row) => {
      const r = row as unknown[];
      return { t: Number(r[0]), o: Number(r[1]), h: Number(r[2]), l: Number(r[3]), c: Number(r[4]), v: Number(r[5]) };
    })
    .filter((c) => [c.t, c.o, c.h, c.l, c.c, c.v].every(Number.isFinite));
}

export function changeFromCandles(candles: Candle[]): { from: number; to: number; pct: number; candles: number } | null {
  if (candles.length < 2) return null;
  const asc = [...candles].sort((a, b) => a.t - b.t);
  const latest = asc[asc.length - 1];
  const target = latest.t - 6 * 86400;
  let from = asc[0];
  for (const candle of asc) if (candle.t <= target) from = candle;
  if (from.t === latest.t || from.c === 0) return null;
  return { from: from.c, to: latest.c, pct: ((latest.c - from.c) / from.c) * 100, candles: asc.length };
}

export function median(values: number[]): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export type Pressure = { buys: number; sells: number; buyVol: number; sellVol: number };

export function tradePressure(payload: unknown): Pressure | null {
  const rows = asArr(asObj(payload).data);
  if (!rows.length) return null;
  const out: Pressure = { buys: 0, sells: 0, buyVol: 0, sellVol: 0 };
  for (const row of rows) {
    const attr = asObj(asObj(row).attributes);
    const vol = num(attr.volume_in_usd) ?? 0;
    if (attr.kind === "sell") {
      out.sells += 1;
      out.sellVol += vol;
    } else if (attr.kind === "buy") {
      out.buys += 1;
      out.buyVol += vol;
    }
  }
  return out.buys || out.sells ? out : null;
}

export type HolderRow = { address: string; label: string | null; percentage: number | null };

export function holdersFrom(payload: unknown): { updated: string | null; list: HolderRow[] } {
  const attr = asObj(asObj(asObj(payload).data).attributes);
  return {
    updated: attr.last_updated_at ? String(attr.last_updated_at) : null,
    list: asArr(attr.holders).map((row) => {
      const h = asObj(row);
      return {
        address: String(h.address || ""),
        label: h.label == null ? null : String(h.label),
        percentage: num(h.percentage),
      };
    }),
  };
}

export function holderIsPool(holder: HolderRow, poolAddrs: Set<string>): boolean {
  if (poolAddrs.has(holder.address)) return true;
  return /pool|amm|raydium|orca|meteora|liquidity/i.test(holder.label || "");
}

export type Insight = { title: string; description: string; posted_at: string | null };

export function insightsFrom(payload: unknown): Insight[] {
  const rows = Array.isArray(payload) ? payload : asArr(asObj(payload).data);
  return rows.map((row) => {
    const o = asObj(row);
    return {
      title: String(o.title || ""),
      description: String(o.description || ""),
      posted_at: o.posted_at ? String(o.posted_at) : null,
    };
  }).filter((row) => row.title);
}
