"use client";

import { Cited } from "@/components/Cited";
import { Scores } from "@/components/Scores";
import { SourcesDrawer } from "@/components/SourcesDrawer";
import type { CompareResult } from "@/lib/types";
import { FormEvent, useState } from "react";

export function CompareForm() {
  const [a, setA] = useState("DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263");
  const [b, setB] = useState("8J69rbLTzWWgUJziFY8jeu5tDwEPBwUz4pKBMr5rpump");
  const [result, setResult] = useState<CompareResult | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [active, setActive] = useState<string | null>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    setResult(null);
    const res = await fetch("/api/compare", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ a, b }),
    });
    const body = await res.json();
    setPending(false);
    if (!res.ok) {
      setError(body.error || "Compare failed.");
      return;
    }
    setResult(body);
  }

  return (
    <div className="space-y-4">
      <form onSubmit={onSubmit} className="grid gap-3 md:grid-cols-2">
        <input aria-label="First mint or ticker" value={a} onChange={(e) => setA(e.target.value)} className="field" />
        <input aria-label="Second mint or ticker" value={b} onChange={(e) => setB(e.target.value)} className="field" />
        <button className="btn btn-primary md:col-span-2" disabled={pending}>{pending ? "Comparing…" : "Compare"}</button>
      </form>
      {error && <p className="card bg-[#f3c7c3] text-[#6d1d1d]" role="alert">{error}</p>}
      {result && (
        <div className="card overflow-x-auto">
          <div className="mb-3 flex flex-wrap gap-4">
            <p className="flex flex-wrap items-center gap-2"><span className="font-semibold">{result.a.symbol}</span> <Scores risk={result.a.risk} confidence={result.a.confidence} /></p>
            <p className="flex flex-wrap items-center gap-2"><span className="font-semibold">{result.b.symbol}</span> <Scores risk={result.b.risk} confidence={result.b.confidence} /></p>
          </div>
          <p className="mb-3 text-sm text-[var(--color-text-muted)]">{result.a.confidence?.note} {result.b.confidence?.note}</p>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b">
                <th className="p-3">Field</th>
                <th className="p-3"><a className="link" href={`/app?q=${result.a.mint}`}>{result.a.symbol}</a></th>
                <th className="p-3"><a className="link" href={`/app?q=${result.b.mint}`}>{result.b.symbol}</a></th>
              </tr>
            </thead>
            <tbody>
              {result.rows.map((row) => (
                <tr key={row.label} className="border-b align-top">
                  <th className="p-3 font-medium">{row.label}</th>
                  <td className="p-3"><Cited line={{ text: row.a.display, cites: row.a.cite ? [row.a.cite] : [] }} sources={result.sources} onOpen={setActive} /></td>
                  <td className="p-3"><Cited line={{ text: row.b.display, cites: row.b.cite ? [row.b.cite] : [] }} sources={result.sources} onOpen={setActive} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="p-4">
            <Cited line={result.verdict} sources={result.sources} onOpen={setActive} />
          </div>
        </div>
      )}
      <SourcesDrawer sources={result?.sources || []} active={active} onClose={() => setActive(null)} />
    </div>
  );
}

