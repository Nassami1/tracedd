import { AppShell } from "@/components/AppShell";
import { brandName } from "@/lib/brand";

const steps = [
  <>
    Prerequisite. Start the server first. Follow the <a className="link" href="https://github.com/Nassami1/tracedd#quickstart">README Quickstart</a>: clone the repo, run <span className="font-mono">npm install</span>, copy <span className="font-mono">.env.example</span> to <span className="font-mono">.env.local</span>, set <span className="font-mono">COINGECKO_API_KEY</span>, then run <span className="font-mono">npm run dev</span>. The skill calls that server. The key never leaves it.
  </>,
  <>
    Copy <span className="font-mono">tracedd-skill</span> to <span className="font-mono">.cursor/skills/tracedd-skill</span>. Leave <span className="font-mono">SKILL.md</span> at the top. Keep <span className="font-mono">references/</span>, <span className="font-mono">examples/</span>, and <span className="font-mono">scripts/</span> beside it. For another agent, put that same folder in that agent&apos;s skills directory.
  </>,
  <>
    Local checks use <span className="font-mono">http://localhost:3000</span>. The client reads <span className="font-mono">BASE_URL</span> and falls back to that address. For a deployed app, set the prefix to your host. Do not invent one. PowerShell: <span className="font-mono">$env:BASE_URL=&quot;https://&lt;your-host&gt;&quot;; npx tsx tracedd-skill/scripts/tracedd-client.ts BONK</span>
  </>,
  <>
    From the repo root, after <span className="font-mono">npm install</span>, run <span className="font-mono">npx tsx tracedd-skill/scripts/tracedd-client.ts BONK</span>. Success is four lines: symbol and decision, <span className="font-mono">Risk &lt;level&gt;</span>, <span className="font-mono">Confidence &lt;level&gt; &lt;pct&gt;%</span>, then the gap list or <span className="font-mono">Key fields present</span>. If the server is down the process prints <span className="font-mono">fetch failed</span> and exits 1. If the key is missing it prints <span className="font-mono">COINGECKO_API_KEY is missing on the server.</span>
  </>,
  <>
    Paste this to the agent: <span className="font-mono">Check the Solana token BONK with TraceDD. Use the running server and repeat only cited figures.</span>
  </>,
  <>
    Server not running: the client prints <span className="font-mono">fetch failed</span>. Start it with <span className="font-mono">npm run dev</span>. Missing key: the client prints <span className="font-mono">COINGECKO_API_KEY is missing on the server.</span> Set it in <span className="font-mono">.env.local</span> and restart the server. Rate limit: the client prints <span className="font-mono">CoinGecko rate limit. Wait a minute and retry.</span> Wait, then run the same command.
  </>,
];

export default function SkillPage() {
  return (
    <AppShell brand={brandName()}>
      <div className="space-y-6">
        <section className="card space-y-3">
          <h1 className="text-4xl font-semibold">Skill</h1>
          <p>The TraceDD skill tells an agent how to check a token, a pasted wallet, or a watchlist without inventing numbers. It lives in the repo at <span className="font-mono">tracedd-skill/</span>.</p>
          <p>Unknown security fields stay unknown. The agent repeats a figure only when the memo cites it.</p>
        </section>
        <hr className="border-[var(--color-border)]" />
        <section className="card space-y-3">
          <h2 className="text-2xl font-semibold">Add it to an agent</h2>
          <ol className="list-decimal space-y-3 pl-5">
            {steps.map((step, index) => <li key={index}>{step}</li>)}
          </ol>
        </section>
        <hr className="border-[var(--color-border)]" />
        <section className="card space-y-3">
          <h2 className="text-2xl font-semibold">What the agent reads</h2>
          <ul className="space-y-2">
            <li><span className="font-mono">SKILL.md</span> — when to use TraceDD and the citation rules.</li>
            <li><span className="font-mono">references/risk-engine.md</span> — PASS, CAUTION, FAIL, and INSUFFICIENT DATA.</li>
            <li><span className="font-mono">references/confidence-rules.md</span> — field scores and stale data.</li>
            <li><span className="font-mono">references/citation-policy.md</span> — which source a number may come from.</li>
            <li><span className="font-mono">references/api-reference.md</span> — the HTTP routes.</li>
            <li><span className="font-mono">references/workflows.md</span> — token, wallet, and watch steps.</li>
            <li><span className="font-mono">examples/</span> — a token check, a wallet digest, and a watch payload.</li>
          </ul>
        </section>
      </div>
    </AppShell>
  );
}
