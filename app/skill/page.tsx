import { AppShell } from "@/components/AppShell";
import { CopyPrompt } from "@/components/CopyPrompt";
import { brandName } from "@/lib/brand";
import { skillLead } from "@/lib/skill-copy";

export default function SkillPage() {
  return (
    <AppShell brand={brandName()}>
      <div className="space-y-6">
        <section className="card space-y-3">
          <h1 className="text-4xl font-semibold">Skill</h1>
          {skillLead.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        </section>
        <hr className="border-[var(--color-border)]" />
        <section className="card space-y-3">
          <h2 className="text-2xl font-semibold">Add it to an agent</h2>
          <p>Give your agent this prompt. It is the whole install.</p>
          <CopyPrompt />
        </section>
        <hr className="border-[var(--color-border)]" />
        <section className="card space-y-3">
          <h2 className="text-2xl font-semibold">If it fails</h2>
          <p><span className="font-mono">fetch failed</span> means the server is not running. Start it with <span className="font-mono">npm run dev</span>.</p>
          <p><span className="font-mono">COINGECKO_API_KEY is missing on the server.</span> means <span className="font-mono">.env.local</span> has no key. Set it and restart the server.</p>
          <p><span className="font-mono">CoinGecko rate limit. Wait a minute and retry.</span> means the plan limit was hit. Wait, then run the same command.</p>
        </section>
      </div>
    </AppShell>
  );
}
