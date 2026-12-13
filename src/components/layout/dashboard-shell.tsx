"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  Bookmark,
  Code2,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ShieldCheck,
  ShoppingBag,
  User,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatNaira } from "@/lib/utils/currency";
import { cn } from "@/lib/utils/cn";
import type { UserRole } from "@/types";

interface DashboardShellProps {
  brandName: string;
  user: {
    fullName: string;
    email: string;
    role: UserRole;
    walletBalanceKobo: number;
    needsPhone?: boolean;
  };
  children: React.ReactNode;
}

const navItems = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/wallet", label: "Wallet", icon: Wallet },
  { href: "/dashboard/orders", label: "My Orders", icon: Package },
  { href: "/services", label: "Buy Service", icon: ShoppingBag },
  { href: "/dashboard/beneficiaries", label: "Beneficiaries", icon: Bookmark },
  { href: "/dashboard/agent", label: "Agent / Reseller", icon: Award },
  { href: "/dashboard/developer", label: "Developer API", icon: Code2 },
  { href: "/dashboard/profile", label: "Profile", icon: User },
];

export function DashboardShell({
  brandName,
  user,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    toast.success("Signed out");
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="sticky top-0 z-40 border-b border-white/60 dark:border-white/10 bg-white/75 dark:bg-card/75 backdrop-blur-xl shadow-[0_4px_24px_-8px_rgba(6,95,70,0.08)]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="lg:hidden"
              aria-label="Toggle navigation"
              onClick={() => setMobileOpen((v) => !v)}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
            <Link href="/" className="flex items-center gap-2 font-bold text-lg">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <span>{brandName}</span>
            </Link>
            <Badge variant="secondary" className="hidden sm:inline-flex capitalize">
              {user.role}
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/dashboard/wallet"
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-secondary/70 px-3 py-2 text-xs sm:text-sm font-semibold text-secondary-foreground"
            >
              <Wallet className="h-4 w-4 text-primary" />
              <span>{formatNaira(user.walletBalanceKobo)}</span>
            </Link>
            {(user.role === "staff" || user.role === "admin") && (
              <Button variant="outline" size="sm" className="hidden sm:inline-flex" asChild>
                <Link href="/staff">Staff Queue</Link>
              </Button>
            )}
            {user.role === "admin" && (
              <Button variant="outline" size="sm" className="hidden sm:inline-flex" asChild>
                <Link href="/admin">Admin</Link>
              </Button>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <aside className="hidden lg:flex w-60 shrink-0 flex-col justify-between">
          <nav className="space-y-1">
            {navItems.map((item) => {
              const active =
                item.href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="border-t border-border pt-4 space-y-3">
            <div className="px-2">
              <p className="text-sm font-semibold truncate">{user.fullName}</p>
              <p className="text-xs text-muted-foreground truncate">{user.email}</p>
            </div>
            <Button
              type="button"
              variant="outline"
              className="w-full justify-start"
              onClick={handleSignOut}
            >
              <LogOut className="h-4 w-4" /> Sign Out
            </Button>
          </div>
        </aside>

        {mobileOpen && (
          <div className="fixed inset-0 top-16 z-30 bg-background/95 p-4 lg:hidden overflow-y-auto">
            <nav className="space-y-1.5">
              {navItems.map((item) => {
                const active =
                  item.href === "/dashboard"
                    ? pathname === "/dashboard"
                    : pathname?.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-4 py-3 text-base font-medium",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "bg-card border border-border text-foreground"
                    )}
                  >
                    <item.icon className="h-5 w-5" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
              {(user.role === "staff" || user.role === "admin") && (
                <Link
                  href="/staff"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-4 py-3 text-base font-medium bg-card border border-border"
                >
                  Staff Queue
                </Link>
              )}
              {user.role === "admin" && (
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-4 py-3 text-base font-medium bg-card border border-border"
                >
                  Admin Console
                </Link>
              )}
              <Button
                type="button"
                variant="destructive"
                className="w-full mt-4"
                onClick={handleSignOut}
              >
                <LogOut className="h-4 w-4" /> Sign Out
              </Button>
            </nav>
          </div>
        )}

        <main className="flex-1 min-w-0 space-y-4">
          {user.needsPhone && pathname !== "/dashboard/profile" && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-400/40 bg-amber-500/10 px-4 py-3 text-sm backdrop-blur-md">
              <p className="text-amber-900 dark:text-amber-200">
                Add your Nigerian WhatsApp / phone number so we can send instant order alerts &amp; receipts.
              </p>
              <Button size="sm" variant="accent" asChild className="shrink-0">
                <Link href="/dashboard/profile">Add Phone Number</Link>
              </Button>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
