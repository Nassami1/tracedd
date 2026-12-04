import { AppShell } from "@/components/AppShell";
import { WatchForm } from "@/components/WatchForm";
import { brandName } from "@/lib/brand";

export default function WatchPage() {
  return (
    <AppShell brand={brandName()}>
      <WatchForm />
    </AppShell>
  );
}
