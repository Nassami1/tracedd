"use client";

import { Cited } from "@/components/Cited";
import { Scores } from "@/components/Scores";
import { SourcesDrawer } from "@/components/SourcesDrawer";
import { defaultRules } from "@/lib/watch";
import type { Cite, Confidence, Line, Snapshot, WatchRules } from "@/lib/types";
import { FormEvent, useEffect, useState } from "react";

type Item = { query: string; rules: WatchRules; snapshot: Snapshot | null };
type Row = {
  query: string;
  error?: string;
  symbol?: string;
  mint?: string;
  decision?: string;
  risk?: { level: "Low" | "Medium" | "High" | "Critical" };
  confidence?: Confidence;
  alerts: { rule: string; line: Line }[];
  sources: Cite[];
};

const KEY = "tracedd.watch.v1";

export function WatchForm() {
  const [items, setItems] = useState<Item[]>([]);
  const [query, setQuery] = useState("");
  const [chatId, setChatId] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [telegram, setTelegram] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [id, setId] = useState("");

  useEffect(() => {
    let watchId = localStorage.getItem("tracedd.watch.id") || "";
    if (!watchId) {
      watchId = crypto.randomUUID();
      localStorage.setItem("tracedd.watch.id", watchId);
    }
    setId(watchId);
    fetch(`/api/watch?id=${encodeURIComponent(watchId)}`)
      .then((res) => res.json())
      .then((body) => {
        const watch = body.watch;
        if (watch?.items?.length) {
          setItems(watch.items.map((item: Item) => ({
            query: String(item?.query || ""),
            rules: { ...defaultRules(), ...(item?.rules || {}) },
            snapshot: item?.snapshot || null,
          })));
        }
        if (watch?.chatId) setChatId(String(watch.chatId));
        if (!watch?.items?.length) {
          const saved = JSON.parse(localStorage.getItem(KEY) || "{}");
          if (Array.isArray(saved.items)) {
            setItems(saved.items.map((item: Item) => ({
              query: String(item?.query || ""),
              rules: { ...defaultRules(), ...(item?.rules || {}) },
              snapshot: item?.snapshot || null,
            })));
          }
          if (!watch?.chatId && saved.chatId) setChatId(String(saved.chatId));
        }
      })
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(KEY, JSON.stringify({ chatId, items }));
  }, [chatId, items, ready]);

  function add(event: FormEvent) {
    event.preventDefault();
    const next = query.trim();
    if (!next) return;
    setItems((list) => [...list, { query: next, rules: defaultRules(), snapshot: null }]);
    setQuery("");
  }

  function patch(index: number, rules: Partial<WatchRules>) {
    setItems((list) => list.map((item, i) => i === index ? { ...item, rules: { ...item.rules, ...rules } } : item));
  }

  async function check() {
    setPending(true);
    setError("");
    const res = await fetch("/api/watch", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, chatId, items }),
    });
    const body = await res.json().catch(() => ({}));
    setPending(false);
    if (!res.ok) {
      setError(body.error || "Watch check failed.");
      return;
    }
    setTelegram(body.telegram || "");
    setRows(body.items || []);
    setItems((list) => list.map((item, index) => ({ ...item, snapshot: body.items?.[index]?.snapshot || item.snapshot })));
  }

  const sources = rows.flatMap((row) => row.sources || []);

  return (
    <div className="space-y-4">
      <form onSubmit={add} className="flex flex-col gap-3 md:flex-row">
        <input aria-label="Mint or ticker to watch" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Mint or ticker" className="field flex-1" />
        <button className="btn btn-primary">Add</button>
      </form>
      <label className="block text-sm">
        Telegram chat id
        <input aria-label="Telegram chat id" value={chatId} onChange={(e) => setChatId(e.target.value)} placeholder="From /start on the bot" className="field mt-1" />
      </label>
      <p className="text-sm text-[var(--color-text-muted)]">The list is saved on the server for this browser. A daily cron can check it while you are offline. The first check saves a baseline and does not alert. Missing figures do not count as zero.</p>
      {items.map((item, index) => (
        <section key={`${item.query}-${index}`} className="card space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-semibold">{item.query}</h2>
            <button type="button" className="btn btn-secondary" onClick={() => setItems((list) => list.filter((_, i) => i !== index))}>Remove</button>
          </div>
          <p className="text-sm text-[var(--color-text-muted)]">{item.snapshot ? `Baseline ${item.snapshot.at}` : "No baseline yet."}</p>
          <div className="grid gap-2 text-sm sm:grid-cols-2">
            <label className="flex items-center gap-2"><input type="checkbox" checked={item.rules.liquidityDrop} onChange={(e) => patch(index, { liquidityDrop: e.target.checked })} /> Liquidity drop % <input aria-label="Liquidity drop percent" className="field w-20" type="number" min={1} max={99} value={item.rules.liquidityDropPct} onChange={(e) => patch(index, { liquidityDropPct: Number(e.target.value) })} /></label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={item.rules.top10} onChange={(e) => patch(index, { top10: e.target.checked })} /> Top 10 above % <input aria-label="Top 10 percent" className="field w-20" type="number" min={1} max={99} value={item.rules.top10Pct} onChange={(e) => patch(index, { top10Pct: Number(e.target.value) })} /></label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={item.rules.mintEnabled} onChange={(e) => patch(index, { mintEnabled: e.target.checked })} /> Mint authority turns on</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={item.rules.freezeEnabled} onChange={(e) => patch(index, { freezeEnabled: e.target.checked })} /> Freeze authority turns on</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={item.rules.newPool} onChange={(e) => patch(index, { newPool: e.target.checked })} /> New pool with daily volume of at least $10k</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={item.rules.sellPressure} onChange={(e) => patch(index, { sellPressure: e.target.checked })} /> Sell share jumps</label>
          </div>
        </section>
      ))}
      <button type="button" className="btn btn-primary" disabled={pending || !items.length} onClick={() => void check()}>{pending ? "Checking…" : "Check watchlist"}</button>
      {error && <p className="card bg-[#f3c7c3] text-[#6d1d1d]" role="alert">{error}</p>}
      {telegram && <p className="text-sm text-[var(--color-text-muted)]">Telegram: {telegram}</p>}
      {rows.map((row, index) => (
        <article key={`${row.query}-${index}`} className="card space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-semibold">{row.symbol || row.query}</h2>
            {row.decision && <span className="rounded-full bg-[var(--color-surface-soft)] px-3 py-1 text-sm font-semibold">{row.decision}</span>}
            <Scores risk={row.risk} confidence={row.confidence} />
          </div>
          {row.error && <p className="text-[#6d1d1d]" role="alert">{row.error}</p>}
          {row.confidence && <p>{row.confidence.note}</p>}
          {row.alerts?.length ? row.alerts.map((alert) => (
            <div key={alert.rule + alert.line.text}>
              <p className="font-semibold">{alert.rule}</p>
              <Cited line={alert.line} sources={sources} onOpen={setActive} />
            </div>
          )) : !row.error && <p className="text-[var(--color-text-muted)]">{row.symbol ? "No rule fired. The baseline is updated." : ""}</p>}
          {row.mint && <a className="link" href={`/app?q=${encodeURIComponent(row.mint)}`}>Open the full memo</a>}
        </article>
      ))}
      <SourcesDrawer sources={sources} active={active} onClose={() => setActive(null)} />
    </div>
  );
}
