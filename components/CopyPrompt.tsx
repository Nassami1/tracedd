"use client";

import { useState } from "react";
import { skillPrompt } from "@/lib/skill-copy";

export function CopyPrompt({ text = skillPrompt }: { text?: string }) {
  const [label, setLabel] = useState("Copy prompt");
  return (
    <div>
      <pre className="overflow-x-auto whitespace-pre-wrap rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-raised)] p-3 text-sm">{text}</pre>
      <button
        type="button"
        className="btn btn-secondary mt-3"
        onClick={() => {
          const done = () => {
            setLabel("Copied");
            window.setTimeout(() => setLabel("Copy prompt"), 2000);
          };
          const fallback = () => {
            const area = document.createElement("textarea");
            area.value = text;
            area.setAttribute("readonly", "");
            area.style.position = "fixed";
            area.style.left = "-9999px";
            document.body.appendChild(area);
            area.select();
            const ok = document.execCommand("copy");
            area.remove();
            if (ok) done();
            else setLabel("Select the prompt and copy it");
          };
          const clip = navigator.clipboard?.writeText(text);
          if (!clip) {
            fallback();
            return;
          }
          void Promise.race([
            clip.then(() => "ok" as const).catch(() => "fail" as const),
            new Promise<"fail">((resolve) => window.setTimeout(() => resolve("fail"), 400)),
          ]).then((result) => {
            if (result === "ok") done();
            else fallback();
          });
        }}
      >
        {label}
      </button>
    </div>
  );
}
