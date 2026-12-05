import { mkdirSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";
import type { Snapshot, WatchRules } from "./types";

export type StoredItem = { query: string; rules: WatchRules; snapshot: Snapshot | null };
export type StoredWatch = { id: string; chatId: string; items: StoredItem[]; updatedAt: string };

const KEY = "tracedd:watch";
const FILE = join(process.cwd(), "data", "watchlist.json");

function kvConfig() {
  const url = (process.env.KV_REST_API_URL || "").replace(/\/$/, "");
  const token = process.env.KV_REST_API_TOKEN || "";
  return url && token ? { url, token } : null;
}

async function readAll(): Promise<StoredWatch[]> {
  const kv = kvConfig();
  if (kv) {
    const res = await fetch(`${kv.url}/get/${KEY}`, { headers: { authorization: `Bearer ${kv.token}` }, cache: "no-store" });
    const body = await res.json().catch(() => ({}));
    const raw = body?.result;
    if (!raw) return [];
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    return Array.isArray(parsed) ? parsed : [];
  }
  try {
    return JSON.parse(readFileSync(FILE, "utf8"));
  } catch {
    return [];
  }
}

async function writeAll(rows: StoredWatch[]) {
  const kv = kvConfig();
  if (kv) {
    const res = await fetch(`${kv.url}/set/${KEY}`, {
      method: "POST",
      headers: { authorization: `Bearer ${kv.token}`, "content-type": "application/json" },
      body: JSON.stringify(rows),
    });
    if (!res.ok) throw new Error("Could not save the watchlist.");
    return;
  }
  mkdirSync(join(process.cwd(), "data"), { recursive: true });
  writeFileSync(FILE, JSON.stringify(rows));
}

export async function loadWatch(id: string): Promise<StoredWatch | null> {
  return (await readAll()).find((row) => row.id === id) || null;
}

export async function listWatches(): Promise<StoredWatch[]> {
  return readAll();
}

export async function saveWatch(row: StoredWatch): Promise<void> {
  const rows = await readAll();
  const next = rows.filter((item) => item.id !== row.id);
  next.push(row);
  await writeAll(next);
}
