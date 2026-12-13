import { AdminShell } from "@/components/layout/admin-shell";
import { requireRole } from "@/lib/auth/session";
import { getPublicSettings } from "@/lib/services/catalogue";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [, { brand }] = await Promise.all([
    requireRole(["admin"], "/admin"),
    getPublicSettings(),
  ]);

  return <AdminShell brandName={brand.name}>{children}</AdminShell>;
}
