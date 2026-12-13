"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, LogIn, MailCheck, RefreshCw } from "lucide-react";
import { loginSchema } from "@/lib/validation/schemas";
import { sanitizeNextPath } from "@/lib/auth/redirect";
import { TurnstileWidget } from "@/components/auth/turnstile-widget";
import { PasswordInput } from "@/components/auth/password-input";
import { HoneypotField } from "@/components/auth/honeypot-field";
import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { z } from "zod";

type LoginValues = z.infer<typeof loginSchema>;

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = sanitizeNextPath(searchParams.get("next"), "/dashboard");
  const urlError = searchParams.get("error");
  const [turnstileToken, setTurnstileToken] = React.useState("");
  const [turnstileResetSignal, setTurnstileResetSignal] = React.useState(0);
  const [needsVerification, setNeedsVerification] = React.useState(false);
  const [resending, setResending] = React.useState(false);
  const [resendDone, setResendDone] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
  });

  const emailValue = useWatch({ control, name: "email", defaultValue: "" });

  async function onSubmit(values: LoginValues) {
    setNeedsVerification(false);
    setResendDone(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, turnstileToken }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === "EMAIL_NOT_CONFIRMED") {
          setNeedsVerification(true);
        }
        toast.error(data.error || "Sign in failed");
        setTurnstileResetSignal((n) => n + 1);
        return;
      }

      toast.success("Welcome back!");
      router.push(nextPath);
      router.refresh();
    } catch {
      toast.error("Network error. Please check your connection.");
    }
  }

  async function handleResendVerification() {
    if (!emailValue?.trim()) {
      toast.error("Enter your email address first so we can resend your link.");
      return;
    }

    setResending(true);
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: emailValue.trim(),
          turnstileToken,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Unable to resend link right now.");
        setTurnstileResetSignal((n) => n + 1);
        return;
      }
      setResendDone(data.message);
      toast.success("Verification email check sent!");
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setResending(false);
    }
  }

  return (
    <Card className="glass-surface border-white/60 dark:border-white/15 shadow-2xl">
      <CardHeader>
        <CardTitle className="text-2xl">Sign in to your account</CardTitle>
        <CardDescription>
          Access your wallet, instant PINs, and cyber café orders.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {urlError === "suspended" && (
          <Alert variant="destructive">
            Your account has been suspended. Please contact support.
          </Alert>
        )}
        {urlError === "auth_callback_failed" && (
          <Alert variant="destructive">
            Verification or sign-in link expired or invalid. Please sign in again or request a new link.
          </Alert>
        )}

        {(needsVerification || resendDone) && (
          <Alert variant={resendDone ? "info" : "warning"}>
            <div className="space-y-2">
              <div className="flex items-start gap-2">
                <MailCheck className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  {resendDone ||
                    "Your email is not verified yet. Check your inbox/spam or resend a fresh link."}
                </span>
              </div>
              {!resendDone && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleResendVerification}
                  disabled={resending}
                >
                  {resending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  Resend Verification Email
                </Button>
              )}
            </div>
          </Alert>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="relative space-y-4">
          <HoneypotField registration={register("website")} />

          <div className="space-y-1.5">
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              {...register("email")}
            />
            {errors.email && (
              <p className="text-xs text-destructive">{errors.email.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Password</Label>
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-primary hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <PasswordInput
              id="password"
              autoComplete="current-password"
              placeholder="••••••••"
              {...register("password")}
            />
            {errors.password && (
              <p className="text-xs text-destructive">
                {errors.password.message}
              </p>
            )}
          </div>

          <TurnstileWidget
            onVerify={setTurnstileToken}
            resetSignal={turnstileResetSignal}
          />

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogIn className="h-4 w-4" />
            )}
            Sign In
          </Button>
        </form>

        <GoogleAuthButton label="Continue with Google" nextPath={nextPath} />
      </CardContent>
      <CardFooter className="flex-col gap-2 border-t border-border pt-4">
        <p className="text-sm text-muted-foreground">
          New here?{" "}
          <Link
            href="/register"
            className="font-semibold text-primary hover:underline"
          >
            Create an account
          </Link>
        </p>
        {!needsVerification && !resendDone && (
          <button
            type="button"
            onClick={handleResendVerification}
            disabled={resending}
            className="text-xs text-muted-foreground hover:text-primary hover:underline"
          >
            Didn&apos;t receive your verification email? Resend link
          </button>
        )}
      </CardFooter>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense
      fallback={
        <Card className="glass-surface">
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            Loading sign-in form...
          </CardContent>
        </Card>
      }
    >
      <LoginFormInner />
    </React.Suspense>
  );
}
