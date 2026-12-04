import { readFileSync, readdirSync } from "fs";
import { join } from "path";
import { confidenceFrom, isStale, riskFrom } from "./rules";
import type { CheckResult } from "./types";

const NA = "data unavailable";

function withScores(row: CheckResult): CheckResult {
  const display = (key: string) => row.facts?.find((fact) => fact.key === key)?.display;
  const present = (key: string) => {
    const value = display(key);
    return !!value && value !== NA;
  };
  return {
    ...row,
    risk: { level: riskFrom(row.decision, row.reasons || []) },
    confidence: confidenceFrom({
      security: present("mint") || present("gt"),
      holders: present("top10"),
      liquidity: present("liquidity"),
      ohlcv: (row.spark?.length || 0) > 0,
      pools: (row.addresses || []).some((item) => item.kind === "account"),
      stale: isStale(row.sources?.[0]?.fetchedAt),
    }),
  };
}

let loaded: CheckResult[] | null = null;

function fixtures(): CheckResult[] {
  if (loaded) return loaded;
  const dir = join(process.cwd(), "lib", "fixtures");
  loaded = readdirSync(dir)
    .filter((name) => name.endsWith(".json"))
    .map((name) => JSON.parse(readFileSync(join(dir, name), "utf8")) as CheckResult)
    .filter((row) => row && typeof row.mint === "string");
  return loaded;
}

export function loadReplay(query: string): CheckResult | null {
  const q = query.trim().toLowerCase();
  try {
    const hit = fixtures().find((row) => row.mint.toLowerCase() === q || row.symbol.toLowerCase() === q || row.query.toLowerCase() === q);
    return hit ? withScores(hit) : null;
  } catch {
    return null;
  }
}
