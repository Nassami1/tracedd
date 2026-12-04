import { publicLinks } from "@/lib/brand";
import Link from "next/link";

const checks = [
  ["Token info", "Name, price, market cap, and volume from CoinGecko."],
  ["Security", "Mint authority, freeze authority, honeypot flag, and GT score."],
  ["Liquidity", "Aggregated liquidity and the deepest pool."],
  ["Holders", "Holder count and top-10 share. Pool split only when a holder matches a pool."],
  ["Price action", "Daily change, weekly candles, and the recent trade mix."],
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
            <Link className="btn btn-primary" href="/app">Check a Token</Link>
            <Link className="btn btn-secondary" href="/wallet">Wallet digest</Link>
            <Link className="btn btn-secondary" href="/watch">Watchlist</Link>
            <a className="btn btn-secondary" href={docs}>Explore Docs</a>
          </div>
        </div>
        <img src="/landing-gift.gif" alt="TraceDD dashboard preview" className="w-full rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm" />
      </section>

      <section className="mt-12">
        <h2 className="text-4xl font-semibold">What TraceDD checks</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {checks.map(([title, body]) => (
            <article key={title} className="card">
              <h3 className="text-2xl font-semibold">{title}</h3>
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
