"use client";

import { Cited } from "@/components/Cited";
import { ExplainButton } from "@/components/ExplainButton";
import { Scores } from "@/components/Scores";
import { SourcesDrawer } from "@/components/SourcesDrawer";
import type { WalletDigest } from "@/lib/types";
import { FormEvent, useState } from "react";

export function WalletForm() {
  const [address, setAddress] = useState("");
  const [digest, setDigest] = useState<WalletDigest | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    setDigest(null);
    const res = await fetch("/api/wallet", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ address }),
    });
    const body = await res.json().catch(() => ({}));
    setPending(false);
    if (!res.ok) {
      setError(body.error || "Wallet check failed.");
      return;
    }
    setDigest(body);
  }

  async function copySummary() {
    if (!digest) return;
    const text = [
      digest.note,
      digest.total?.text || "",
      ...digest.holdings.map((row) => `${row.symbol} ${row.result.decision} risk ${row.result.risk.level}. Balance ${row.amount}. ${row.value.text}`),
      "Powered by CoinGecko API. Informational only. Not financial advice.",
    ].filter(Boolean).join("\n");
    await navigator.clipboard.writeText(text);
    setCopied(true);
  }

  const facts = digest
    ? digest.holdings.flatMap((row) => [
        { key: `${row.mint}-decision`, label: `${row.symbol} decision`, display: row.result.decision },
        { key: `${row.mint}-value`, label: `${row.symbol} value`, display: row.value.text },
      ])
    : [];

  return (
    <div className="space-y-4">
      <form onSubmit={onSubmit} className="flex flex-col gap-3 md:flex-row">
        <input aria-label="Solana wallet address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Paste a Solana address" className="field flex-1" />
        <button className="btn btn-primary" disabled={pending}>{pending ? "Reading…" : "Read wallet"}</button>
      </form>
      <p className="text-sm text-[var(--color-text-muted)]">Address paste only. TraceDD does not ask for a connection or a signature. Up to four holdings worth at least $1 are checked.</p>
      {error && <p className="card bg-[#f3c7c3] text-[#6d1d1d]" role="alert">{error}</p>}
      {digest && (
        <div className="space-y-4">
          <section className="card space-y-3">
            <h1 className="text-3xl font-semibold">Wallet digest</h1>
            <p className="break-all font-mono text-sm">{digest.address}</p>
            <p>{digest.note}</p>
            {digest.coverage && <p className="text-sm">Data coverage: {digest.coverage.checked} of {digest.coverage.found} assets fully checked.</p>}
            {!!digest.errors?.length && digest.errors.map((item) => <p key={item} className="text-[#6d1d1d]" role="alert">{item}</p>)}
            <p className="text-sm">Low {digest.counts.Low} · Medium {digest.counts.Medium} · High {digest.counts.High} · Critical {digest.counts.Critical}</p>
            {digest.total && <Cited line={digest.total} sources={digest.sources} onOpen={setActive} />}
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-secondary" onClick={() => void copySummary()}>{copied ? "Copied" : "Copy summary"}</button>
            </div>
            <ExplainButton facts={facts} />
          </section>
          {digest.empty && <p className="card">No token balances came back for this address.</p>}
          {digest.holdings.map((row) => (
            <article key={row.mint} className="card space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-2xl font-semibold">{row.symbol}</h2>
                <span className="rounded-full bg-[var(--color-surface-soft)] px-3 py-1 text-sm font-semibold">{row.result.decision}</span>
                <Scores risk={row.result.risk} confidence={row.result.confidence} />
              </div>
              <p className="break-all font-mono text-sm text-[var(--color-text-muted)]">{row.mint}</p>
              <Cited line={row.value} sources={digest.sources} onOpen={setActive} />
              {row.lines.map((line, index) => <Cited key={index} line={line} sources={digest.sources} onOpen={setActive} />)}
              <p className="text-sm">{row.result.confidence.note}</p>
              <a className="link" href={`/app?q=${encodeURIComponent(row.mint)}`}>Open the full memo</a>
            </article>
          ))}
          {!!digest.skipped.length && (
            <section className="card">
              <h2 className="text-xl font-semibold">Not checked</h2>
              <ul className="mt-2 space-y-1 text-sm">
                {digest.skipped.map((row) => <li key={row.mint} className="break-all font-mono">{row.mint} · {row.amount}</li>)}
              </ul>
            </section>
          )}
        </div>
      )}
      <SourcesDrawer sources={digest?.sources || []} active={active} onClose={() => setActive(null)} />
    </div>
  );
}
