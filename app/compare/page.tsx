import { AppShell } from "@/components/AppShell";
import { CompareForm } from "@/components/CompareForm";
import { brandName } from "@/lib/brand";
import { Suspense } from "react";

export default function ComparePage() {
  return (
    <AppShell brand={brandName()}>
      <Suspense fallback={<p>Loading…</p>}>
        <CompareForm />
      </Suspense>
    </AppShell>
  );
}
