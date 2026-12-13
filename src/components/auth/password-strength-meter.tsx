"use client";

import { evaluatePasswordStrength } from "@/lib/validation/schemas";
import { cn } from "@/lib/utils/cn";

export function PasswordStrengthMeter({ password }: { password: string }) {
  if (!password) return null;

  const { score, label, checks } = evaluatePasswordStrength(password);

  const barColor =
    score >= 4
      ? "bg-emerald-500"
      : score === 3
        ? "bg-emerald-400"
        : score === 2
          ? "bg-amber-500"
          : "bg-destructive";

  return (
    <div className="space-y-1.5 pt-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-muted-foreground">Password strength</span>
        <span
          className={cn(
            "font-semibold",
            score >= 3
              ? "text-emerald-600 dark:text-emerald-400"
              : score === 2
                ? "text-amber-600 dark:text-amber-400"
                : "text-destructive"
          )}
        >
          {label}
        </span>
      </div>
      <div className="grid grid-cols-4 gap-1">
        {[1, 2, 3, 4].map((step) => (
          <div
            key={step}
            className={cn(
              "h-1.5 rounded-full transition-colors",
              score >= step ? barColor : "bg-muted"
            )}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground">
        <span className={checks.minLength ? "text-emerald-600 dark:text-emerald-400" : ""}>
          {checks.minLength ? "✓" : "•"} 8+ chars
        </span>
        <span
          className={
            checks.hasUpper && checks.hasLower
              ? "text-emerald-600 dark:text-emerald-400"
              : ""
          }
        >
          {checks.hasUpper && checks.hasLower ? "✓" : "•"} Upper &amp; lower
        </span>
        <span className={checks.hasNumber ? "text-emerald-600 dark:text-emerald-400" : ""}>
          {checks.hasNumber ? "✓" : "•"} Number
        </span>
      </div>
    </div>
  );
}
