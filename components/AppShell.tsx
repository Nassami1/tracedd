export function AppShell({ children }: { brand?: string; children: React.ReactNode }) {
  return <main className="shell py-6">{children}</main>;
}
