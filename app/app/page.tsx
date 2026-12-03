import { AppShell } from "@/components/AppShell";
import { Checker } from "@/components/Checker";
import { brandName } from "@/lib/brand";
import { Suspense } from "react";

export default function AppPage() {
  return (
    <AppShell brand={brandName()}>
      <Suspense fallback={<p>Loading…</p>}>
        <Checker />
      </Suspense>
    </AppShell>
  );
}
