"use client";

import type { Cite } from "@/lib/types";

export function SourcesDrawer({
  sources,
  active,
  onClose,
}: {
  sources: Cite[];
  active: string | null;
  onClose: () => void;
}) {
  const cite = sources.find((item) => item.id === active);
  if (!cite) return null;
  return (
    <aside className="fixed inset-x-0 bottom-0 z-40 h-[70vh] w-full overflow-auto border-t border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-xl sm:inset-y-0 sm:left-auto sm:h-auto sm:max-w-md sm:border-l sm:border-t-0">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-lg font-semibold">{cite.label}: {cite.display}</h2>
        <button type="button" onClick={onClose} className="btn btn-secondary">Close</button>
      </div>
      <p className="mt-3 break-all font-mono text-xs text-[var(--color-text-muted)]">{cite.endpoint}</p>
      <p className="mt-1 text-sm text-[var(--color-text-muted)]">Fetched {cite.fetchedAt} · {cite.latencyMs} ms</p>
      <p className="mt-3 text-sm">Raw CoinGecko snippet</p>
      <pre className="mt-1 whitespace-pre-wrap rounded-xl bg-[#1e2b1d] p-3 text-xs text-[#f7f9e9]">{cite.snippet}</pre>
    </aside>
  );
}
