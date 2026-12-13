import Link from "next/link";
import { ClipboardCheck, ShieldCheck } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { getPublicSettings } from "@/lib/services/catalogue";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function StaffLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [session, { brand }] = await Promise.all([
    requireRole(["staff", "admin"], "/staff"),
    getPublicSettings(),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-card">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link href="/staff" className="flex items-center gap-2 font-bold text-lg">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <ClipboardCheck className="h-4 w-4" />
              </span>
              <span>{brand.name} Staff</span>
            </Link>
            <Badge variant="accent" className="capitalize">
              {session.profile.role}
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href="/dashboard">Customer View</Link>
            </Button>
            {session.profile.role === "admin" && (
              <Button size="sm" asChild>
                <Link href="/admin">
                  <ShieldCheck className="h-4 w-4" /> Admin
                </Link>
              </Button>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}
