"use client";

import { Cited } from "./Cited";
import { ExplainButton } from "./ExplainButton";
import { Scores } from "./Scores";
import type { CheckResult } from "@/lib/types";
import { explorerLinks } from "@/lib/parse";
import { REASON_LABEL } from "@/lib/rules";

const tone = {
  PASS: "bg-[#d7efcf] text-[#1e4d28]",
  CAUTION: "bg-[#f3e2a8] text-[#5c4308]",
  FAIL: "bg-[#f3c7c3] text-[#6d1d1d]",
  "INSUFFICIENT DATA": "bg-[#e7e3c2] text-[#3d3a28]",
};

export function MemoView({
  result,
  onOpen,
  onMove,
  moveBusy,
  children,
}: {
  result: CheckResult;
  onOpen: (id: string) => void;
  onMove?: () => void;
  moveBusy?: boolean;
  children?: React.ReactNode;
}) {
  const min = Math.min(...result.spark);
  const max = Math.max(...result.spark);
  const spark = result.spark.length > 1
    ? result.spark.map((value, index) => {
        const x = (index / (result.spark.length - 1)) * 280;
        const y = max === min ? 32 : 60 - ((value - min) / (max - min)) * 56;
        return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
      }).join(" ")
    : "";

  const byId = (id: string) => result.sections.find((section) => section.id === id);
  const mainIds = ["price", "liquidity", "peers"];
  const sideIds = ["security", "holders"];
  const block = (id: string) => {
    const section = byId(id);
    if (!section) return null;
    return (
      <section key={id} className="card">
        <h2 className="text-xl font-semibold">{section.title}</h2>
        <div className="mt-2 space-y-2 text-base">
          {section.lines.map((row, index) => <Cited key={index} line={row} sources={result.sources} onOpen={onOpen} />)}
        </div>
      </section>
    );
  };

  return (
    <article className="space-y-4">
      <header className="card flex flex-wrap items-center gap-3">
        {result.image && <img src={result.image} alt="" className="h-12 w-12 rounded-full" />}
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-semibold">{result.name}{result.symbol.toLowerCase() !== result.name.toLowerCase() && <span className="text-[var(--color-text-muted)]"> {result.symbol}</span>}</h1>
          <p className="break-all font-mono text-sm text-[var(--color-text-muted)]">{result.mint}</p>
          <p className="mt-1 flex flex-wrap gap-3 text-sm">
            {explorerLinks(result.mint, "token").map((link) => (
              <a key={link.href} className="link" href={link.href} target="_blank" rel="noreferrer">{link.label}</a>
            ))}
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-sm font-semibold ${tone[result.decision]}`}>{result.decision}</span>
        <Scores risk={result.risk} confidence={result.confidence} />
        {result.thin && <span className="rounded-full bg-[var(--color-surface-soft)] px-3 py-1 text-sm">Thin data</span>}
      </header>
      {!!result.reasons.length && (
        <p className="text-base text-[var(--color-text-muted)]">{result.reasons.map((reason) => REASON_LABEL[reason] || reason).join(" · ")}</p>
      )}
      {result.confidence?.note && <p className="text-base">{result.confidence.note}</p>}
      {!!result.confidence?.fields?.length && (
        <ul className="flex flex-wrap gap-2 text-sm">
          {result.confidence.fields.map((field) => (
            <li key={field.field} className="rounded-full bg-[var(--color-surface-soft)] px-3 py-1">{field.field}: {field.state}</li>
          ))}
        </ul>
      )}
      <ExplainButton facts={result.facts.map((fact) => ({ key: fact.key, label: fact.label, display: fact.display }))} />
      <div className="dash">
        <div className="space-y-4">
          {spark && (
            <figure className="card">
              <svg viewBox="0 0 280 80" className="h-24 w-full" role="img" aria-label="Daily close sparkline">
                <path d={spark} fill="none" stroke="#4e944f" strokeWidth="2.5" />
              </svg>
              <figcaption className="text-sm text-[var(--color-text-muted)]">
                Daily closes by CoinGecko.{" "}
                {result.sparkCite && (
                  <button type="button" className="link" onClick={() => onOpen(result.sparkCite as string)}>Verify OHLCV</button>
                )}
              </figcaption>
            </figure>
          )}
          {mainIds.map(block)}
          {children}
          <p className="text-base">
            <a className="link" href={result.jupiter} target="_blank" rel="noreferrer">Open this mint in Jupiter</a>
            <span className="text-[var(--color-text-muted)]"> · quote check only, no transaction is sent</span>
          </p>
        </div>
        <div className="space-y-4">
          {sideIds.map(block)}
          <section className="card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-semibold">Why did it move?</h2>
              {!result.move.triggered && onMove && (
                <button type="button" onClick={onMove} disabled={moveBusy} className="btn btn-secondary">
                  {moveBusy ? "Looking…" : "Explain anyway"}
                </button>
              )}
            </div>
            {result.move.triggered ? (
              <div className="mt-2 space-y-2">
                {result.move.bullets.map((row, index) => <Cited key={index} line={row} sources={result.sources} onOpen={onOpen} />)}
              </div>
            ) : (
              <p className="mt-2 text-[var(--color-text-muted)]">The daily move is inside the quiet band, so this stays collapsed.</p>
            )}
          </section>
          {(result.addresses || []).length > 0 && (
            <details className="card">
              <summary className="cursor-pointer text-xl font-semibold">On-chain addresses</summary>
              <ul className="mt-2 space-y-2 text-sm">
                {(result.addresses || []).map((row) => (
                  <li key={row.address} className="break-all">
                    <span className="font-medium">{row.label}</span>{" "}
                    <span className="font-mono text-[var(--color-text-muted)]">{row.address}</span>{" "}
                    {explorerLinks(row.address, row.kind).map((link) => (
                      <a key={link.href} className="link ml-2" href={link.href} target="_blank" rel="noreferrer">{link.label}</a>
                    ))}
                  </li>
                ))}
              </ul>
            </details>
          )}
          <details className="card text-sm">
            <summary className="cursor-pointer text-xl font-semibold">Machine-readable decision</summary>
            <pre className="mt-2 overflow-auto whitespace-pre-wrap text-xs">{JSON.stringify(result.action, null, 2)}</pre>
          </details>
        </div>
      </div>
    </article>
  );
}
