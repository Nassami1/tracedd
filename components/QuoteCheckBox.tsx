"use client";

import { useState } from "react";

type Quote = {
  verdict: "OK" | "FLAG" | "BLOCK";
  marketDisplay: string;
  quotedDisplay: string;
  gapDisplay: string;
  source: { endpoint: string; fetchedAt: string; snippet: string };
  error?: string;
};

const tone: Record<Quote["verdict"], string> = {
  OK: "bg-[#d7efcf] text-[#1e4d28]",
  FLAG: "bg-[#f3e2a8] text-[#5c4308]",
  BLOCK: "bg-[#f3c7c3] text-[#6d1d1d]",
};

export function QuoteCheckBox({ mint }: { mint: string }) {
  const [price, setPrice] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setQuote(null);
    const res = await fetch("/api/quote-check", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ mint, quotedPriceUsd: Number(price) }),
    });
    const body = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(body.error || "Quote check failed.");
      return;
    }
    setQuote(body);
  }

  return (
    <form onSubmit={submit} className="card">
      <h2 className="font-semibold">Check my swap</h2>
      <p className="mt-1 text-[var(--color-text-muted)]">Compare a quoted price with the CoinGecko onchain price. Over 100 bps flags. Over 300 bps blocks.</p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          value={price}
          onChange={(event) => setPrice(event.target.value)}
          inputMode="decimal"
          placeholder="Quoted price in USD"
          className="field"
          aria-label="Quoted price in USD"
        />
        <button disabled={busy || !price} className="btn btn-primary">
          {busy ? "Checking…" : "Check quote"}
        </button>
      </div>
      {error && <p className="mt-2 text-[#6d1d1d]" role="alert">{error}</p>}
      {quote && (
        <div className="mt-3 text-sm">
          <span className={`rounded-full px-2 py-1 font-semibold ${tone[quote.verdict]}`}>{quote.verdict}</span>
          <p className="mt-2">Market {quote.marketDisplay} · quoted {quote.quotedDisplay} · gap {quote.gapDisplay}</p>
          <button type="button" onClick={() => setOpen((v) => !v)} className="link mt-2">Verify market price</button>
          {open && (
            <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-[#1e2b1d] p-3 text-xs text-[#f7f9e9]">
              {quote.source.endpoint}{"\n"}{quote.source.fetchedAt}{"\n"}{quote.source.snippet}
            </pre>
          )}
        </div>
      )}
    </form>
  );
}
