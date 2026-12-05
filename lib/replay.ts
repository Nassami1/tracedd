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
  const stale = isStale(row.sources?.[0]?.fetchedAt);
  return {
    ...row,
    risk: { level: riskFrom(row.decision, row.reasons || []) },
    confidence: confidenceFrom([
      { field: "Mint authority", present: present("mint"), stale },
      { field: "Freeze authority", present: present("freeze"), stale },
      { field: "Honeypot flag", present: present("honeypot") && display("honeypot") !== "unknown", stale },
      { field: "Top 10 holders", present: present("top10"), stale },
      { field: "Liquidity", present: present("liquidity"), stale },
      { field: "Price", present: present("price"), stale },
      { field: "Pools", present: (row.addresses || []).some((item) => item.kind === "account"), stale },
      { field: "Daily candles", present: (row.spark?.length || 0) > 0, stale },
    ]),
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
