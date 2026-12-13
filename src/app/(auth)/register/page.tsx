"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { AlertCircle, CheckCircle2, Loader2, RefreshCw, UserPlus } from "lucide-react";
import { registerSchema } from "@/lib/validation/schemas";
import { TurnstileWidget } from "@/components/auth/turnstile-widget";
import { PasswordInput } from "@/components/auth/password-input";
import { PasswordStrengthMeter } from "@/components/auth/password-strength-meter";
import { HoneypotField } from "@/components/auth/honeypot-field";
import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { z } from "zod";

type RegisterValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const [doneMessage, setDoneMessage] = React.useState<string | null>(null);
  const [submittedEmail, setSubmittedEmail] = React.useState("");
  const [formError, setFormError] = React.useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = React.useState("");
  const [turnstileResetSignal, setTurnstileResetSignal] = React.useState(0);
  const [resending, setResending] = React.useState(false);

  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
  });

  const passwordValue = useWatch({
    control,
    name: "password",
    defaultValue: "",
  });

  async function onSubmit(values: RegisterValues) {
    setFormError(null);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, turnstileToken }),
      });
      const data = await res.json();
      if (!res.ok) {
        const message = data.error || "Sign up failed. Please review your details.";
        if (data.fieldErrors && typeof data.fieldErrors === "object") {
          for (const [field, fieldMsg] of Object.entries(data.fieldErrors)) {
            if (
              field === "fullName" ||
              field === "phone" ||
              field === "email" ||
              field === "password" ||
              field === "confirmPassword"
            ) {
              setError(field, { message: String(fieldMsg) });
            }
          }
        }
        setFormError(message);
        toast.error(message);
        setTurnstileResetSignal((n) => n + 1);
        return;
      }

      if (data.requiresEmailVerification === false) {
        toast.success("Account created!");
        router.push("/dashboard");
        router.refresh();
        return;
      }

      toast.success("Verification email sent!");
      setSubmittedEmail(values.email.trim().toLowerCase());
      setDoneMessage(data.message);
    } catch {
      const message = "Network error. Please check your connection and try again.";
      setFormError(message);
      toast.error(message);
    }
  }

  async function handleResend() {
    if (!submittedEmail) return;
    setResending(true);
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: submittedEmail,
          turnstileToken,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Unable to resend right now.");
        return;
      }
      toast.success(data.message);
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setResending(false);
    }
  }

  if (doneMessage) {
    return (
      <Card className="glass-surface border-white/60 dark:border-white/15 shadow-2xl">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-primary">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <CardTitle>Check your email</CardTitle>
          <CardDescription>{doneMessage}</CardDescription>
        </CardHeader>
        <CardFooter className="flex-col gap-2.5">
          <Button asChild className="w-full">
            <Link href="/login">Go to Sign In</Link>
          </Button>
          {submittedEmail && (
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={handleResend}
              disabled={resending}
            >
              {resending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              Resend Verification Link
            </Button>
          )}
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card className="glass-surface border-white/60 dark:border-white/15 shadow-2xl">
      <CardHeader>
        <CardTitle className="text-2xl">Create your free account</CardTitle>
        <CardDescription>
          Get a Naira wallet for instant exam PINs, bills, and cyber café services.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {formError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-semibold">Unable to create account</p>
              <p className="text-xs leading-relaxed opacity-95">{formError}</p>
            </div>
          </Alert>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="relative space-y-4">
          <HoneypotField registration={register("website")} />

          <div className="space-y-1.5">
            <Label htmlFor="fullName">Full Name</Label>
            <Input
              id="fullName"
              placeholder="Chinedu Okafor"
              autoComplete="name"
              aria-invalid={Boolean(errors.fullName)}
              {...register("fullName")}
            />
            {errors.fullName && (
              <p className="text-xs font-medium text-destructive">
                {errors.fullName.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="phone">Phone Number (WhatsApp preferred)</Label>
            <Input
              id="phone"
              type="tel"
              placeholder="08012345678"
              autoComplete="tel"
              aria-invalid={Boolean(errors.phone)}
              {...register("phone")}
            />
            {errors.phone && (
              <p className="text-xs font-medium text-destructive">
                {errors.phone.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              aria-invalid={Boolean(errors.email)}
              {...register("email")}
            />
            {errors.email && (
              <p className="text-xs font-medium text-destructive">
                {errors.email.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <PasswordInput
                id="password"
                placeholder="Min 8 chars, A-z, 0-9"
                autoComplete="new-password"
                aria-invalid={Boolean(errors.password)}
                {...register("password")}
              />
              {errors.password && (
                <p className="text-xs font-medium text-destructive">
                  {errors.password.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword">Confirm Password</Label>
              <PasswordInput
                id="confirmPassword"
                placeholder="Repeat password"
                autoComplete="new-password"
                aria-invalid={Boolean(errors.confirmPassword)}
                {...register("confirmPassword")}
              />
              {errors.confirmPassword && (
                <p className="text-xs font-medium text-destructive">
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>
          </div>

          <PasswordStrengthMeter password={passwordValue} />

          <TurnstileWidget
            onVerify={setTurnstileToken}
            resetSignal={turnstileResetSignal}
          />

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}
            Create Account
          </Button>
        </form>

        <GoogleAuthButton label="Sign up with Google" nextPath="/dashboard" />
      </CardContent>
      <CardFooter className="justify-center border-t border-border pt-4">
        <p className="text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-primary hover:underline"
          >
            Sign in
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
