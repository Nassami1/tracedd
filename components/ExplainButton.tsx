"use client";

import { useState } from "react";

export function ExplainButton({ facts }: { facts: { key: string; label: string; display: string }[] }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function run() {
    setPending(true);
    setError("");
    const res = await fetch("/api/explain", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ facts }),
    });
    const body = await res.json().catch(() => ({}));
    setPending(false);
    if (!res.ok) {
      setError(body.error || "Explanation failed.");
      return;
    }
    setText(body.text || "");
  }

  return (
    <div className="space-y-2">
      <button type="button" className="btn btn-secondary" onClick={() => void run()} disabled={pending || !facts.length}>
        {pending ? "Commenting…" : "Comment on these numbers"}
      </button>
      {error && <p className="text-[#6d1d1d]" role="alert">{error}</p>}
      {text && <p>{text}</p>}
    </div>
  );
}
