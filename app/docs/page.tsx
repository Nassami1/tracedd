import { AppShell } from "@/components/AppShell";
import { brandName } from "@/lib/brand";
import { readFileSync, readdirSync } from "fs";
import { join } from "path";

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
            {page.split("\n").map((line, index) => {
              if (line.trim() === "---") return <hr key={index} className="border-[var(--color-border)]" />;
              if (line.startsWith("# ")) return <h1 key={index} className="text-4xl font-semibold">{line.slice(2)}</h1>;
              if (line.startsWith("## ")) return <h2 key={index} className="text-2xl font-semibold">{line.slice(3)}</h2>;
              if (line.startsWith("- ")) return <p key={index} className="pl-4">{`• ${line.slice(2)}`}</p>;
              if (!line.trim()) return null;
              return <p key={index}>{line}</p>;
            })}
          </section>
        ))}
      </article>
    </AppShell>
  );
}
