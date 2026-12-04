import { AppShell } from "@/components/AppShell";
import { WalletForm } from "@/components/WalletForm";
import { brandName } from "@/lib/brand";

export default function WalletPage() {
  return (
    <AppShell brand={brandName()}>
      <WalletForm />
    </AppShell>
  );
}
