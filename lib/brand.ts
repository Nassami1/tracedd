export function brandName() {
  return process.env.BRAND_NAME?.trim() || "TraceDD";
}

export type PublicLink = { label: string; href: string; pending: boolean };

export function publicLinks(): PublicLink[] {
  const user = (process.env.TELEGRAM_BOT_USERNAME || "TraceDDRadarBot").replace(/^@/, "").trim();
  const docs = process.env.DOCS_URL?.trim() || "/docs";
  const rows = [
    { label: "Contest", href: process.env.CONTEST_URL?.trim() || "" },
    { label: "Builder Kit", href: process.env.BUILDER_KIT_URL?.trim() || "https://faint-thicket-5vqq.here.now/index.html" },
    { label: "Docs", href: docs },
    { label: "GitHub", href: process.env.GITHUB_URL?.trim() || "https://github.com/Nassami1/tracedd" },
    { label: "Telegram", href: user ? `https://t.me/${user}` : "" },
  ];
  return rows.map((row) => ({ ...row, pending: !row.href }));
}
