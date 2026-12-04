"use client";

import Link from "next/link";
import { useState } from "react";

export function SiteHeader({
  brand,
  github,
  docs,
  telegram,
}: {
  brand: string;
  github: string;
  docs: string;
  telegram: string;
}) {
  const [open, setOpen] = useState(false);
  const item = "btn btn-secondary";
  const links = (
    <>
      {github ? <a className={item} href={github}>GitHub</a> : <span className={`${item} opacity-70`} title="Set GITHUB_URL">GitHub</span>}
      <a className={item} href={docs}>Docs</a>
      {telegram ? <a className={item} href={telegram}>Telegram</a> : <span className={`${item} opacity-70`} title="Set TELEGRAM_BOT_USERNAME">Telegram</span>}
      <Link className={item} href="/wallet" onClick={() => setOpen(false)}>Wallet</Link>
      <Link className={item} href="/watch" onClick={() => setOpen(false)}>Watch</Link>
      <Link className="btn btn-primary" href="/app" onClick={() => setOpen(false)}>Open Dashboard</Link>
    </>
  );
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-[var(--color-bg)]/95 backdrop-blur">
      <div className="shell flex items-center justify-between gap-3 py-3">
        <Link href="/" className="flex items-center gap-2">
          <img src="/logo.svg" alt="" className="h-10" />
          <span className="text-lg font-semibold">{brand}</span>
        </Link>
        <nav className="hidden items-center gap-2 md:flex">{links}</nav>
        <button type="button" className="btn btn-secondary md:hidden" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          {open ? "Close" : "Menu"}
        </button>
      </div>
      {open && <nav className="shell flex flex-col gap-2 pb-4 md:hidden">{links}</nav>}
    </header>
  );
}
