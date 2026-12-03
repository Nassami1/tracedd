import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { brandName, publicLinks } from "@/lib/brand";
import "./globals.css";

export const metadata: Metadata = {
  title: brandName(),
  description: "Cited due diligence for long-tail Solana tokens, powered by the CoinGecko API.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const links = publicLinks();
  const href = (label: string) => links.find((link) => link.label === label)?.href || "";
  return (
    <html lang="en">
      <body>
        <SiteHeader brand={brandName()} github={href("GitHub")} docs={href("Docs")} telegram={href("Telegram")} />
        {children}
        <footer className="shell flex flex-col gap-4 py-10 text-base">
          <img src="/brand/coingecko.svg" alt="CoinGecko" className="h-8 w-auto self-start rounded bg-[var(--color-accent-strong)] px-2 py-1" />
          <p className="text-[var(--color-text-muted)]">
            Powered by the CoinGecko API. Onchain calls use network id <span className="font-mono">solana</span>.{" "}
            <a className="link" href="https://brand.coingecko.com/resources/attribution-guide">Attribution guide</a>.
            Informational only. Not financial advice.
          </p>
          <p className="flex flex-wrap gap-3 text-sm">
            {href("GitHub") ? <a className="link" href={href("GitHub")}>GitHub</a> : <span>GitHub not set</span>}
            <a className="link" href={href("Docs")}>Docs</a>
            {href("Telegram") ? <a className="link" href={href("Telegram")}>Telegram</a> : <span>Telegram not set</span>}
          </p>
        </footer>
      </body>
    </html>
  );
}
