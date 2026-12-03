export type Decision = "PASS" | "CAUTION" | "FAIL";
export type QuoteVerdict = "OK" | "FLAG" | "BLOCK";

export type ToolResult<T = unknown> = {
  data: T | null;
  error?: string;
  meta: { endpoint: string; fetchedAt: string; latencyMs: number; status: number };
};

export type ToolEvent = {
  name: string;
  endpoint: string;
  latencyMs: number;
  ok: boolean;
  error?: string;
};

export type Cite = {
  id: string;
  label: string;
  display: string;
  endpoint: string;
  fetchedAt: string;
  latencyMs: number;
  snippet: string;
};

export type Line = { text: string; cites: string[] };
export type Section = { id: string; title: string; lines: Line[] };
export type Fact = { key: string; label: string; display: string; cite: string | null };

export type Metrics = {
  price_usd: number | null;
  liquidity_usd: number | null;
  top10_pct: number | null;
  volume24h_usd: number | null;
  change24h_pct: number | null;
};

export type ActionJson = {
  mint: string;
  decision: Decision;
  reasons: string[];
  metrics: Metrics;
  sources: { label: string; endpoint: string; fetched_at: string }[];
  quote_check: null | {
    market_price_usd: number;
    quoted_price_usd: number;
    gap_bps: number;
    verdict: QuoteVerdict;
  };
};

export type CheckResult = {
  query: string;
  mint: string;
  name: string;
  symbol: string;
  image: string | null;
  decision: Decision;
  reasons: string[];
  thin: boolean;
  metrics: Metrics;
  facts: Fact[];
  sections: Section[];
  move: { triggered: boolean; bullets: Line[] };
  spark: number[];
  sparkCite: string | null;
  sources: Cite[];
  tools: ToolEvent[];
  jupiter: string;
  addresses: { label: string; address: string; kind: "token" | "account" }[];
  action: ActionJson;
};

export type CompareResult = {
  a: CheckResult;
  b: CheckResult;
  rows: { label: string; a: Fact; b: Fact }[];
  verdict: Line;
  sources: Cite[];
};
