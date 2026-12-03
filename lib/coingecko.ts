import type { ToolResult } from "./types";

const BASE = "https://pro-api.coingecko.com/api/v3";
const TTL_OK = 5 * 60 * 1000;
const TTL_ERR = 30 * 1000;
const cache = new Map<string, { exp: number; value: ToolResult }>();
const inflight = new Map<string, Promise<ToolResult>>();
const recent: number[] = [];

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function gate() {
  const now = Date.now();
  while (recent.length && recent[0] < now - 60_000) recent.shift();
  if (recent.length >= 400) await sleep(1000);
  recent.push(Date.now());
}

function redact(text: string) {
  const key = process.env.COINGECKO_API_KEY;
  return key ? text.split(key).join("[redacted]") : text;
}

async function cg(path: string, params?: Record<string, string>): Promise<ToolResult> {
  const query = params ? `?${new URLSearchParams(params)}` : "";
  const endpoint = path + query;
  const hit = cache.get(endpoint);
  if (hit && hit.exp > Date.now()) return hit.value;
  const pending = inflight.get(endpoint);
  if (pending) return pending;
  const run = fetchOnce(endpoint);
  inflight.set(endpoint, run);
  try {
    return await run;
  } finally {
    inflight.delete(endpoint);
  }
}

async function fetchOnce(endpoint: string): Promise<ToolResult> {
  const key = process.env.COINGECKO_API_KEY;
  if (!key) {
    return { data: null, error: "COINGECKO_API_KEY is missing on the server.", meta: { endpoint, fetchedAt: new Date().toISOString(), latencyMs: 0, status: 0 } };
  }
  let lastStatus = 0;
  let lastError = "CoinGecko request failed.";
  for (let attempt = 0; attempt < 3; attempt++) {
    await gate();
    const started = Date.now();
    try {
      const res = await fetch(BASE + endpoint, {
        headers: { "x-cg-pro-api-key": key, accept: "application/json" },
        signal: AbortSignal.timeout(15_000),
        cache: "no-store",
      });
      lastStatus = res.status;
      const text = await res.text();
      if (res.status === 429 || res.status >= 500) {
        lastError = res.status === 429 ? "CoinGecko rate limit. Wait a minute and retry." : `CoinGecko returned ${res.status}.`;
        await sleep(400 * 2 ** attempt);
        continue;
      }
      let data: unknown = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        data = null;
      }
      const value: ToolResult = {
        data: res.ok ? data : null,
        error: res.ok ? undefined : redact(text).slice(0, 180) || `CoinGecko returned ${res.status}.`,
        meta: { endpoint, fetchedAt: new Date().toISOString(), latencyMs: Date.now() - started, status: res.status },
      };
      cache.set(endpoint, { exp: Date.now() + (res.ok ? TTL_OK : TTL_ERR), value });
      if (cache.size > 200) {
        const oldest = cache.keys().next().value;
        if (oldest) cache.delete(oldest);
      }
      return value;
    } catch {
      lastError = "CoinGecko request timed out.";
      await sleep(400 * 2 ** attempt);
    }
  }
  const value: ToolResult = {
    data: null,
    error: lastError,
    meta: { endpoint, fetchedAt: new Date().toISOString(), latencyMs: 0, status: lastStatus },
  };
  cache.set(endpoint, { exp: Date.now() + TTL_ERR, value });
  return value;
}

const enc = (address: string) => encodeURIComponent(address);

export const getTokenInfo = (address: string) => cg(`/onchain/networks/solana/tokens/${enc(address)}/info`);
export const getTokenData = (address: string) => cg(`/onchain/networks/solana/tokens/${enc(address)}`);
export const getPools = (address: string) =>
  cg(`/onchain/networks/solana/tokens/${enc(address)}/pools`, { include: "base_token,quote_token,dex", page: "1" });
export const getHolders = (address: string) =>
  cg(`/onchain/networks/solana/tokens/${enc(address)}/top_holders`, { holders: "10" });
export const getOhlcv = (address: string) =>
  cg(`/onchain/networks/solana/tokens/${enc(address)}/ohlcv/day`, { aggregate: "1", limit: "8", currency: "usd" });
export const getTrades = (address: string) =>
  cg(`/onchain/networks/solana/tokens/${enc(address)}/trades`, { trading_period: "1d", per_page: "40" });
export const searchPools = (query: string) =>
  cg("/onchain/search/pools", { query, network: "solana", include: "base_token,quote_token,dex", page: "1" });
export const getTrending = () => cg("/onchain/networks/solana/trending_pools", { duration: "24h", include: "base_token,dex" });
export const getInsights = (coinId: string) => cg("/insights", { coin_id: coinId, per_page: "3" });
