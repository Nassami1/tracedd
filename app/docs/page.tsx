import { AppShell } from "@/components/AppShell";
import { CopyPrompt } from "@/components/CopyPrompt";
import { brandName } from "@/lib/brand";
import { readFileSync, readdirSync } from "fs";
import { join } from "path";
import type { ReactNode } from "react";

function blocks(page: string): ReactNode[] {
  const lines = page.split("\n");
  const out: ReactNode[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.startsWith("```")) {
      const body: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].startsWith("```")) {
        body.push(lines[i]);
        i += 1;
      }
      out.push(<CopyPrompt key={out.length} text={body.join("\n").trim()} />);
      i += 1;
      continue;
    }
    if (line.trim() === "---") out.push(<hr key={out.length} className="border-[var(--color-border)]" />);
    else if (line.startsWith("# ")) out.push(<h1 key={out.length} className="text-4xl font-semibold">{line.slice(2)}</h1>);
    else if (line.startsWith("## ")) out.push(<h2 key={out.length} className="text-2xl font-semibold">{line.slice(3)}</h2>);
    else if (line.startsWith("- ")) out.push(<p key={out.length} className="pl-4">{`• ${line.slice(2)}`}</p>);
    else if (line.trim()) out.push(<p key={out.length}>{line}</p>);
    i += 1;
  }
  return out;
}

export default function DocsPage() {
  const dir = join(process.cwd(), "docs");
  const pages = readdirSync(dir)
    .filter((name) => name.endsWith(".md"))
    .sort()
    .map((name) => readFileSync(join(dir, name), "utf8"));
  return (
    <AppShell brand={brandName()}>
      <article className="space-y-8">
        {pages.map((page) => (
          <section key={page.slice(0, 40)} className="card space-y-3">
            {blocks(page)}
          </section>
        ))}
      </article>
    </AppShell>
  );
}
