import { CopyPrompt } from "@/components/CopyPrompt";
import { publicLinks } from "@/lib/brand";
import { skillLead } from "@/lib/skill-copy";
import { BookOpen, Coins, Droplets, LineChart, Search, Shield, Sparkles, Users, Wallet, Bell, type LucideIcon } from "lucide-react";
import Link from "next/link";

const checks: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: Shield, title: "Security", body: "Mint authority, freeze authority, honeypot flag, and GT score." },
  { icon: Droplets, title: "Liquidity", body: "Aggregated liquidity and the deepest pool." },
  { icon: Users, title: "Holders", body: "Holder count and top-10 share. Pool split only when a holder matches a pool." },
  { icon: LineChart, title: "Price action", body: "Daily change, weekly candles, and the recent trade mix." },
  { icon: Coins, title: "Token info", body: "Name, price, market cap, and volume from CoinGecko." },
];

export default function HomePage() {
  const docs = publicLinks().find((link) => link.label === "Docs")?.href || "/docs";
  return (
    <div className="shell py-8">
      <section className="grid items-center gap-8 lg:grid-cols-2">
        <div>
          <p className="text-sm uppercase tracking-wide text-[var(--color-text-muted)]">Solana token check</p>
          <h1 className="mt-2 text-5xl font-semibold leading-tight">Check a Solana token. See where each number came from.</h1>
          <p className="mt-4 text-xl">
            Paste a mint or ticker. TraceDD calls the CoinGecko API and returns a memo you can open line by line.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link className="btn btn-primary" href="/app"><Search size={18} aria-hidden /> Check a Token</Link>
            <Link className="btn btn-secondary" href="/wallet"><Wallet size={18} aria-hidden /> Wallet digest</Link>
            <Link className="btn btn-secondary" href="/watch"><Bell size={18} aria-hidden /> Watchlist</Link>
            <Link className="btn btn-secondary" href="/skill"><Sparkles size={18} aria-hidden /> Skill</Link>
            <a className="btn btn-secondary" href={docs}><BookOpen size={18} aria-hidden /> Explore Docs</a>
          </div>
        </div>
        <img src="/landing-gift.gif" alt="TraceDD dashboard preview" className="w-full rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm" />
      </section>

      <section className="mt-12">
        <h2 className="text-4xl font-semibold">What TraceDD checks</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {checks.map(({ icon: Icon, title, body }) => (
            <article key={title} className="card">
              <Icon size={22} aria-hidden className="text-[var(--color-accent-strong)]" />
              <h3 className="mt-2 text-2xl font-semibold">{title}</h3>
              <p className="mt-1 text-[var(--color-text-muted)]">{body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-12 grid gap-4 lg:grid-cols-3">
        {["Paste a mint or ticker.", "The server calls CoinGecko. The key stays on the server.", "Read the memo and open a chip for the raw response."].map((step, index) => (
          <article key={step} className="card bg-[var(--color-surface-soft)]">
            <p className="text-sm text-[var(--color-text-muted)]">Step {index + 1}</p>
            <p className="mt-1 text-xl">{step}</p>
          </article>
        ))}
      </section>

      <section id="skill" className="card mt-12 space-y-3">
        <h2 className="text-4xl font-semibold">Skill</h2>
        {skillLead.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        <h3 className="text-2xl font-semibold">Add it to an agent</h3>
        <p>Give your agent this prompt. It is the whole install.</p>
        <CopyPrompt />
      </section>

      <section className="card mt-12">
        <h2 className="text-3xl font-semibold">Data sources</h2>
        <p className="mt-2">Onchain figures use CoinGecko with network id solana. Addresses link to Solana Explorer and Solscan. A Jupiter link is included. TraceDD does not send a transaction.</p>
      </section>

      <section className="mt-12 rounded-2xl bg-[var(--color-surface-soft)] px-6 py-8">
        <h2 className="text-4xl font-semibold">Open a check</h2>
        <p className="mt-2">BONK and Wojak are on the dashboard as examples.</p>
        <Link className="btn btn-primary mt-4" href="/app">Open Dashboard</Link>
      </section>
    </div>
  );
}
