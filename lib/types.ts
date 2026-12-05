export type Decision = "PASS" | "CAUTION" | "FAIL" | "INSUFFICIENT DATA";
export type QuoteVerdict = "OK" | "FLAG" | "BLOCK";
export type RiskLevel = "Low" | "Medium" | "High" | "Critical";
export type ConfidenceLevel = "Low" | "Medium" | "High";

export type FieldMark = { field: string; state: "present" | "missing" | "stale" };

export type Confidence = {
  level: ConfidenceLevel;
  pct: number;
  missing: string[];
  note: string;
  fields: FieldMark[];
};

export type SnapCite = { endpoint: string; fetchedAt: string };

export type Snapshot = {
  mint: string;
  symbol: string;
  at: string;
  liquidity_usd: number | null;
  top10_pct: number | null;
  mintActive: boolean | null;
  freezeActive: boolean | null;
  pools: { address: string; volume24h: number | null }[];
  sellShare: number | null;
  cites: Partial<Record<"liquidity" | "top10" | "mint" | "freeze" | "pools" | "trades", SnapCite>>;
};

export type WatchRules = {
  liquidityDrop: boolean;
  liquidityDropPct: number;
  top10: boolean;
  top10Pct: number;
  mintEnabled: boolean;
  freezeEnabled: boolean;
  newPool: boolean;
  sellPressure: boolean;
};

export type WatchHit = {
  rule: "liquidity_drop" | "top10" | "mint" | "freeze" | "new_pool" | "sell_pressure";
  text: string;
  fields: ("liquidity" | "top10" | "mint" | "freeze" | "pools" | "trades")[];
};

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
  risk?: RiskLevel;
  confidence?: ConfidenceLevel;
};

export type CheckResult = {
  query: string;
  mint: string;
  name: string;
  symbol: string;
  image: string | null;
  decision: Decision;
  reasons: string[];
  risk: { level: RiskLevel };
  confidence: Confidence;
  snapshot?: Snapshot;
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

export type WalletHolding = {
  mint: string;
  symbol: string;
  amount: string;
  value: Line;
  lines: Line[];
  result: CheckResult;
};

export type WalletDigest = {
  address: string;
  empty: boolean;
  note: string;
  total: Line | null;
  counts: Record<RiskLevel, number>;
  holdings: WalletHolding[];
  skipped: { mint: string; amount: string }[];
  sources: Cite[];
  errors: string[];
  coverage: { checked: number; found: number };
};
