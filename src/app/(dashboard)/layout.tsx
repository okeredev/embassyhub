import { DashboardShell } from "@/components/layout/dashboard-shell";
import { requireAuth } from "@/lib/auth/session";
import { getPublicSettings } from "@/lib/services/catalogue";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [session, { brand }] = await Promise.all([
    requireAuth("/dashboard"),
    getPublicSettings(),
  ]);

  return (
    <DashboardShell
      brandName={brand.name}
      user={{
        fullName: session.profile.full_name || session.email,
        email: session.email,
        role: session.profile.role,
        walletBalanceKobo: session.walletBalanceKobo,
        needsPhone: !session.profile.phone?.trim(),
      }}
    >
      {children}
    </DashboardShell>
  );
}
