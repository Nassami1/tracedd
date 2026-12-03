export function fmtUsd(n: number): string {
  const sign = n < 0 ? "-" : "";
  const abs = Math.abs(n);
  if (abs === 0) return "$0.00";
  if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `${sign}$${(abs / 1e3).toFixed(2)}k`;
  if (abs >= 1) return `${sign}$${abs.toFixed(2)}`;
  if (abs >= 0.0001) return `${sign}$${abs.toFixed(6)}`;
  const digits = Math.min(12, Math.ceil(-Math.log10(abs)) + 3);
  return `${sign}$${abs.toFixed(digits)}`;
}

export function fmtPct(n: number): string {
  const sign = n > 0 ? "+" : "";
  return `${sign}${n.toFixed(2)}%`;
}

export function fmtPlainPct(n: number): string {
  return `${n.toFixed(2)}%`;
}

export function fmtInt(n: number): string {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(n);
}

export function clip(value: unknown): string {
  const text = JSON.stringify(value, null, 2) ?? "null";
  return text.length > 1200 ? `${text.slice(0, 1200)}\n…` : text;
}
