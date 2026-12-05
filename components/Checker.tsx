"use client";

import { MemoView } from "@/components/MemoView";
import { QuoteCheckBox } from "@/components/QuoteCheckBox";
import { SourcesDrawer } from "@/components/SourcesDrawer";
import { ToolCallLog } from "@/components/ToolCallLog";
import type { CheckResult, ToolEvent } from "@/lib/types";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

let bootedQuery = "";

const DEMOS = [
  { label: "BONK", q: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263" },
  { label: "Wojak", q: "8J69rbLTzWWgUJziFY8jeu5tDwEPBwUz4pKBMr5rpump" },
];

export function Checker() {
  const params = useSearchParams();
  const router = useRouter();
  const [input, setInput] = useState(params.get("q") || "");
  const [tools, setTools] = useState<ToolEvent[]>([]);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [active, setActive] = useState<string | null>(null);

  async function run(q: string, move = false) {
    const query = q.trim();
    if (!query) return;
    setPending(true);
    setError("");
    setActive(null);
    setTools([]);
    if (!move) setResult(null);
    router.replace(`/app?q=${encodeURIComponent(query)}${move ? "&move=1" : ""}`);
    const res = await fetch(`/api/check/stream?q=${encodeURIComponent(query)}${move ? "&move=1" : ""}`);
    if (!res.ok || !res.body) {
      setPending(false);
      setError("The check request failed.");
      return;
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = "";
    for (;;) {
      const step = await reader.read();
      if (step.done) break;
      buf += decoder.decode(step.value, { stream: true });
      const parts = buf.split(/\r?\n\r?\n/);
      buf = parts.pop() || "";
      for (const part of parts) {
        const event = part.match(/^event: (.+)$/m)?.[1];
        const data = part.match(/^data: (.*)$/m)?.[1];
        if (!event || !data) continue;
        const json = JSON.parse(data);
        if (event === "tool") setTools((prev) => [...prev, json]);
        if (event === "result") setResult(json);
        if (event === "error") setError(json.message || "Check failed.");
      }
    }
    setPending(false);
  }

  useEffect(() => {
    const q = params.get("q") || "";
    const key = `${q}:${params.get("move") || ""}`;
    if (!q || bootedQuery === key) return;
    bootedQuery = key;
    void run(q, params.get("move") === "1");
    // Shared links boot once. Strict-mode remounts must not fire a second check.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void run(input);
  }

  return (
    <div className="space-y-4">
      <form onSubmit={onSubmit} className="space-y-3">
        <label className="block font-medium" htmlFor="mint">Solana mint or ticker</label>
        <div className="flex max-w-3xl flex-col gap-2 sm:flex-row">
          <input id="mint" value={input} onChange={(event) => setInput(event.target.value)} placeholder="Mint address or ticker" className="field" />
          <button className="btn btn-primary" disabled={pending}>{pending ? "Checking…" : "Check"}</button>
        </div>
        <div className="flex gap-2">
          {DEMOS.map((demo) => (
            <button key={demo.q} type="button" className="btn btn-soft" onClick={() => { setInput(demo.q); void run(demo.q); }}>
              {demo.label}
            </button>
          ))}
        </div>
      </form>
      {(tools.length > 0 || pending) && (
        <details className="card" open={pending}>
          <summary className="cursor-pointer font-semibold">CoinGecko calls {pending ? "· running" : `· ${tools.length}`}</summary>
          <div className="mt-2"><ToolCallLog tools={tools} pending={pending} /></div>
        </details>
      )}
      {error && <p className="card bg-[#f3c7c3] text-[#6d1d1d]" role="alert">{error}</p>}
      {result && (
        <MemoView result={result} onOpen={setActive} moveBusy={pending} onMove={() => void run(result.mint, true)}>
          <QuoteCheckBox mint={result.mint} />
        </MemoView>
      )}
      <SourcesDrawer sources={result?.sources || []} active={active} onClose={() => setActive(null)} />
    </div>
  );
}

