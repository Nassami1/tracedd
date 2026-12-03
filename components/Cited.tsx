"use client";

import type { Cite, Line } from "@/lib/types";

export function Cited({
  line,
  sources,
  onOpen,
}: {
  line: Line;
  sources: Cite[];
  onOpen: (id: string) => void;
}) {
  return (
    <p className="leading-relaxed">
      {line.text}{" "}
      {line.cites.map((id) => {
        const cite = sources.find((item) => item.id === id);
        if (!cite) return null;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onOpen(id)}
            className="mx-0.5 inline rounded-full bg-[var(--color-surface-soft)] px-2 py-0.5 text-xs text-[#1e4d28] underline"
          >
            [{cite.label}: {cite.display}]
          </button>
        );
      })}
    </p>
  );
}
