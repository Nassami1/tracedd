import { readFileSync, readdirSync } from "fs";
import { join } from "path";
import type { CheckResult } from "./types";

let loaded: CheckResult[] | null = null;

function fixtures(): CheckResult[] {
  if (loaded) return loaded;
  const dir = join(process.cwd(), "lib", "fixtures");
  loaded = readdirSync(dir)
    .filter((name) => name.endsWith(".json"))
    .map((name) => JSON.parse(readFileSync(join(dir, name), "utf8")) as CheckResult);
  return loaded;
}

export function loadReplay(query: string): CheckResult | null {
  const q = query.trim().toLowerCase();
  try {
    return fixtures().find((row) => row.mint.toLowerCase() === q || row.symbol.toLowerCase() === q || row.query.toLowerCase() === q) || null;
  } catch {
    return null;
  }
}
