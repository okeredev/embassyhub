import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { loginSchema } from "@/lib/validation/schemas";
import {
  checkRateLimit,
  peekRateLimit,
  rateLimitHeaders,
  resetRateLimit,
} from "@/lib/rate-limit";
import {
  AUTH_LIMITS,
  formatLockoutMinutes,
  hashAuthIdentifier,
  isHoneypotTriggered,
  normalizeEmail,
  verifySameOrigin,
  verifyTurnstileToken,
} from "@/lib/auth/security";
import { getClientIp } from "@/lib/utils/ip";
import { isSupabaseConfigured } from "@/lib/env";

export async function POST(request: NextRequest) {
  const originCheck = verifySameOrigin(request);
  if (!originCheck.ok) {
    return NextResponse.json(
      { error: originCheck.error, code: "FORBIDDEN_ORIGIN" },
      { status: 403 }
    );
  }

  const ip = getClientIp(request);
  const ipRl = await checkRateLimit(
    `auth:login:ip:${ip}`,
    AUTH_LIMITS.loginIpMax,
    AUTH_LIMITS.loginIpWindowSec
  );
  if (!ipRl.allowed) {
    const mins = formatLockoutMinutes(ipRl.resetEpoch);
    return NextResponse.json(
      {
        error: `Too many sign-in attempts from this network. Please wait ${mins} minute${mins === 1 ? "" : "s"} before trying again.`,
        code: "RATE_LIMITED",
      },
      { status: 429, headers: rateLimitHeaders(ipRl) }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Authentication backend is not connected yet. Add your free Supabase URL and keys in .env.local and restart the server.",
        code: "AUTH_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload.", code: "BAD_REQUEST" },
      { status: 400 }
    );
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] || "form");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || "Please enter a valid email and password.",
        code: "VALIDATION_ERROR",
        fieldErrors,
      },
      { status: 400 }
    );
  }

  if (isHoneypotTriggered(parsed.data.website)) {
    return NextResponse.json(
      { error: "Unable to verify request.", code: "BOT_DETECTED" },
      { status: 400 }
    );
  }

  const turnstile = await verifyTurnstileToken(parsed.data.turnstileToken, ip);
  if (!turnstile.ok) {
    return NextResponse.json(
      {
        error: turnstile.error || "Human security check failed. Please retry.",
        code: "TURNSTILE_FAILED",
      },
      { status: 400 }
    );
  }

  const email = normalizeEmail(parsed.data.email);
  const emailFailKey = `auth:login:fail:${hashAuthIdentifier(email)}`;

  const lockoutStatus = await peekRateLimit(
    emailFailKey,
    AUTH_LIMITS.loginEmailFailMax,
    AUTH_LIMITS.loginEmailWindowSec
  );

  if (!lockoutStatus.allowed) {
    const mins = formatLockoutMinutes(lockoutStatus.resetEpoch);
    return NextResponse.json(
      {
        error: `Too many incorrect password attempts. Sign-in for this account is paused for ${mins} minute${mins === 1 ? "" : "s"} for security. You can also reset your password below.`,
        code: "ACCOUNT_COOLDOWN",
        retryAfterMinutes: mins,
      },
      { status: 429, headers: rateLimitHeaders(lockoutStatus) }
    );
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    const msg = error?.message || "";
    const isUnconfirmed =
      error?.code === "email_not_confirmed" ||
      /email not confirmed/i.test(msg);

    if (isUnconfirmed) {
      return NextResponse.json(
        {
          error:
            "Your email address is not verified yet. Open the confirmation link in your inbox (or spam folder), or resend a fresh link below.",
          code: "EMAIL_NOT_CONFIRMED",
        },
        { status: 403, headers: rateLimitHeaders(ipRl) }
      );
    }

    if (error?.status === 429 || /rate limit/i.test(msg)) {
      return NextResponse.json(
        {
          error: "Too many authentication requests right now. Please wait a minute and try again.",
          code: "RATE_LIMITED",
        },
        { status: 429, headers: rateLimitHeaders(ipRl) }
      );
    }

    const failedResult = await checkRateLimit(
      emailFailKey,
      AUTH_LIMITS.loginEmailFailMax,
      AUTH_LIMITS.loginEmailWindowSec
    );

    if (!failedResult.allowed) {
      const mins = formatLockoutMinutes(failedResult.resetEpoch);
      return NextResponse.json(
        {
          error: `Incorrect email or password. Maximum failed attempts reached — account sign-in is paused for ${mins} minutes. Use Forgot Password if you forgot your password.`,
          code: "ACCOUNT_COOLDOWN",
          retryAfterMinutes: mins,
        },
        { status: 429, headers: rateLimitHeaders(failedResult) }
      );
    }

    const attemptsLeft = failedResult.remaining;
    return NextResponse.json(
      {
        error: `Incorrect email or password. Please check your spelling or Caps Lock and try again. (${attemptsLeft} attempt${attemptsLeft === 1 ? "" : "s"} remaining before a 15-minute cooldown.)`,
        code: "INVALID_CREDENTIALS",
        remainingAttempts: attemptsLeft,
      },
      { status: 401, headers: rateLimitHeaders(ipRl) }
    );
  }

  await resetRateLimit(emailFailKey);

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_suspended")
    .eq("id", data.user.id)
    .single();

  if (profile?.is_suspended) {
    await supabase.auth.signOut();
    return NextResponse.json(
      {
        error: "Your account is currently suspended. Please contact customer support for assistance.",
        code: "ACCOUNT_SUSPENDED",
      },
      { status: 403 }
    );
  }

  return NextResponse.json(
    {
      success: true,
      role: profile?.role || "customer",
    },
    { headers: rateLimitHeaders(ipRl) }
  );
}
