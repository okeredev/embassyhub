"use client";

import * as React from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { AlertCircle, Loader2, Mail } from "lucide-react";
import { forgotPasswordSchema } from "@/lib/validation/schemas";
import { TurnstileWidget } from "@/components/auth/turnstile-widget";
import { HoneypotField } from "@/components/auth/honeypot-field";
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

type ForgotValues = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordPage() {
  const [sent, setSent] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = React.useState("");
  const [turnstileResetSignal, setTurnstileResetSignal] = React.useState(0);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  async function onSubmit(values: ForgotValues) {
    setFormError(null);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, turnstileToken }),
      });
      const data = await res.json();
      if (!res.ok) {
        const message = data.error || "Unable to send reset link right now.";
        setFormError(message);
        toast.error(message);
        setTurnstileResetSignal((n) => n + 1);
        return;
      }
      setSent(true);
    } catch {
      const message = "Network error. Please check your connection and try again.";
      setFormError(message);
      toast.error(message);
    }
  }

  return (
    <Card className="glass-surface border-white/60 dark:border-white/15 shadow-2xl">
      <CardHeader>
        <CardTitle>Reset your password</CardTitle>
        <CardDescription>
          Enter your email and we will send you a password reset link.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {formError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <p className="text-xs leading-relaxed">{formError}</p>
          </Alert>
        )}

        {sent ? (
          <Alert variant="info">
            If an account exists for that email address, we have sent a password
            recovery link. Check your inbox and spam folder.
          </Alert>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="relative space-y-4">
            <HoneypotField registration={register("website")} />

            <div className="space-y-1.5">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                aria-invalid={Boolean(errors.email)}
                {...register("email")}
              />
              {errors.email && (
                <p className="text-xs font-medium text-destructive">
                  {errors.email.message}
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
                <Mail className="h-4 w-4" />
              )}
              Send Reset Link
            </Button>
          </form>
        )}
      </CardContent>
      <CardFooter className="justify-center border-t border-border pt-4">
        <Link
          href="/login"
          className="text-sm font-semibold text-primary hover:underline"
        >
          Back to Sign In
        </Link>
      </CardFooter>
    </Card>
  );
}
