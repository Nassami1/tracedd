import type { Confidence, RiskLevel } from "@/lib/types";

const riskTone: Record<RiskLevel, string> = {
  Low: "bg-[#d7efcf] text-[#1e4d28]",
  Medium: "bg-[#f3e2a8] text-[#5c4308]",
  High: "bg-[#f6d7b0] text-[#6a3b08]",
  Critical: "bg-[#f3c7c3] text-[#6d1d1d]",
};

const confidenceTone: Record<Confidence["level"], string> = {
  High: "bg-[#d7efcf] text-[#1e4d28]",
  Medium: "bg-[#f3e2a8] text-[#5c4308]",
  Low: "bg-[#f3c7c3] text-[#6d1d1d]",
};

export function Scores({ risk, confidence }: { risk?: { level: RiskLevel }; confidence?: Confidence }) {
  if (!risk || !confidence) return null;
  return (
    <>
      <span className={`rounded-full px-3 py-1 text-sm font-semibold ${riskTone[risk.level]}`}>Risk {risk.level}</span>
      <span className={`rounded-full px-3 py-1 text-sm font-semibold ${confidenceTone[confidence.level]}`}>Confidence {confidence.level} {confidence.pct}%</span>
    </>
  );
}
