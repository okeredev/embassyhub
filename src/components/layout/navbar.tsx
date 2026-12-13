"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, ShieldCheck, Wallet, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { formatNaira } from "@/lib/utils/currency";
import { cn } from "@/lib/utils/cn";
import type { UserRole } from "@/types";

interface NavbarProps {
  brandName: string;
  user?: {
    fullName: string;
    role: UserRole;
    walletBalanceKobo: number;
  } | null;
}

const navLinks = [
  { href: "/services", label: "Services" },
  { href: "/developers", label: "API Docs" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function Navbar({ brandName, user }: NavbarProps) {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/60 dark:border-white/10 bg-white/75 dark:bg-card/75 backdrop-blur-xl shadow-[0_4px_24px_-8px_rgba(6,95,70,0.08)]">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5 font-bold text-lg">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <span className="tracking-tight">{brandName}</span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-muted",
                  pathname?.startsWith(link.href)
                    ? "text-primary bg-secondary/70"
                    : "text-muted-foreground"
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="hidden md:flex items-center gap-2.5">
          <ThemeToggle />
          {user ? (
            <>
              <Link
                href="/dashboard/wallet"
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-secondary/60 px-3 py-2 text-xs font-semibold text-secondary-foreground hover:bg-secondary"
              >
                <Wallet className="h-4 w-4 text-primary" />
                <span>{formatNaira(user.walletBalanceKobo)}</span>
              </Link>
              {(user.role === "staff" || user.role === "admin") && (
                <Button variant="outline" size="sm" asChild>
                  <Link href="/staff">Staff Queue</Link>
                </Button>
              )}
              {user.role === "admin" && (
                <Button variant="outline" size="sm" asChild>
                  <Link href="/admin">Admin</Link>
                </Button>
              )}
              <Button size="sm" asChild>
                <Link href="/dashboard">Dashboard</Link>
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" asChild>
                <Link href="/login">Sign In</Link>
              </Button>
              <Button asChild>
                <Link href="/register">Create Account</Link>
              </Button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Toggle menu"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {open && (
        <div className="border-t border-border bg-card px-4 py-4 md:hidden space-y-3">
          <div className="flex flex-col space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-3 text-base font-medium hover:bg-muted"
              >
                {link.label}
              </Link>
            ))}
          </div>
          <div className="border-t border-border pt-3 flex flex-col gap-2">
            {user ? (
              <>
                <Link
                  href="/dashboard/wallet"
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between rounded-lg bg-secondary px-4 py-3 text-sm font-semibold text-secondary-foreground"
                >
                  <span className="flex items-center gap-2">
                    <Wallet className="h-4 w-4 text-primary" /> Wallet Balance
                  </span>
                  <span>{formatNaira(user.walletBalanceKobo)}</span>
                </Link>
                <Button asChild className="w-full" onClick={() => setOpen(false)}>
                  <Link href="/dashboard">Go to Dashboard</Link>
                </Button>
                {(user.role === "staff" || user.role === "admin") && (
                  <Button
                    variant="outline"
                    asChild
                    className="w-full"
                    onClick={() => setOpen(false)}
                  >
                    <Link href="/staff">Staff Queue</Link>
                  </Button>
                )}
                {user.role === "admin" && (
                  <Button
                    variant="outline"
                    asChild
                    className="w-full"
                    onClick={() => setOpen(false)}
                  >
                    <Link href="/admin">Admin Console</Link>
                  </Button>
                )}
              </>
            ) : (
              <>
                <Button
                  variant="outline"
                  asChild
                  className="w-full"
                  onClick={() => setOpen(false)}
                >
                  <Link href="/login">Sign In</Link>
                </Button>
                <Button asChild className="w-full" onClick={() => setOpen(false)}>
                  <Link href="/register">Create Free Account</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
