import { AppShell } from "@/components/AppShell";
import { brandName } from "@/lib/brand";

const steps = [
  "Copy the tracedd-skill folder into the agent's skills directory. In Cursor that is .cursor/skills/tracedd inside the project, or the user skills folder if the agent should have it in every project.",
  "Keep the folder name and leave SKILL.md at the top. The references, examples, and scripts folders stay beside it.",
  "Start the TraceDD server, or set BASE_URL to the deployed app. The skill calls that server. The CoinGecko key stays on the server.",
  "Ask the agent to check a mint, read a pasted wallet, or watch a token. It should open SKILL.md, then follow references/workflows.md.",
  "Point the agent at tracedd-skill/scripts/tracedd-client.ts for a token check: npx tsx tracedd-skill/scripts/tracedd-client.ts BONK",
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
            {steps.map((step) => <li key={step}>{step}</li>)}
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
