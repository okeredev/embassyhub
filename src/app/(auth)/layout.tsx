import Link from "next/link";
import { Lock, ShieldCheck } from "lucide-react";
import { BRAND_CONFIG } from "@/config/brand";
import { ThemeToggle } from "@/components/layout/theme-toggle";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-h-screen flex flex-col overflow-hidden bg-background">
      {/* Subtle mirror-glass ambient glow */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-32 -left-24 h-80 w-80 rounded-full bg-emerald-500/15 blur-3xl" />
        <div className="absolute top-1/3 -right-24 h-96 w-96 rounded-full bg-amber-400/10 blur-3xl" />
        <div className="absolute -bottom-32 left-1/3 h-80 w-80 rounded-full bg-emerald-700/15 blur-3xl" />
      </div>

      <header className="relative z-10 flex items-center justify-between px-4 sm:px-8 h-16 border-b border-white/60 dark:border-white/10 bg-white/75 dark:bg-card/75 backdrop-blur-xl">
        <Link href="/" className="flex items-center gap-2.5 font-bold text-lg">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <span>{BRAND_CONFIG.name}</span>
        </Link>
        <div className="flex items-center gap-3">
          <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
            <Lock className="h-3 w-3" /> Encrypted Session
          </span>
          <ThemeToggle />
        </div>
      </header>

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md">{children}</div>
        <p className="mt-6 text-center text-xs text-muted-foreground max-w-sm">
          Protected by HTTP-only sessions, Postgres Row-Level Security, and rate-limited login protection.
        </p>
      </main>
    </div>
  );
}
