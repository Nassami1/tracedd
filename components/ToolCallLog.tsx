"use client";

import type { ToolEvent } from "@/lib/types";

export function ToolCallLog({ tools, pending }: { tools: ToolEvent[]; pending: boolean }) {
  if (!tools.length && !pending) return null;
  return (
    <ol className="space-y-1 text-sm">
      {tools.map((tool, index) => (
        <li key={`${tool.name}-${index}`} className="flex flex-wrap justify-between gap-2 font-mono text-xs">
          <span>{tool.ok ? "✓" : "×"} {tool.name}{tool.error ? ` — ${tool.error}` : ""}</span>
          <span className="text-[var(--color-text-muted)]">{tool.endpoint} · {tool.latencyMs} ms</span>
        </li>
      ))}
      {pending && <li className="text-[var(--color-text-muted)]">Still calling CoinGecko…</li>}
    </ol>
  );
}
