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
  verifyTurnstileToken,
} from "@/lib/auth/security";
import { getClientIp } from "@/lib/utils/ip";
import { isSupabaseConfigured } from "@/lib/env";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const ipRl = await checkRateLimit(
    `auth:login:ip:${ip}`,
    AUTH_LIMITS.loginIpMax,
    AUTH_LIMITS.loginIpWindowSec
  );
  if (!ipRl.allowed) {
    return NextResponse.json(
      { error: "Too many sign-in attempts from this network. Please wait a few minutes." },
      { status: 429, headers: rateLimitHeaders(ipRl) }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Authentication is not connected yet. Add your free Supabase keys in .env.local to enable sign in.",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid credentials" },
      { status: 400 }
    );
  }

  if (isHoneypotTriggered(parsed.data.website)) {
    return NextResponse.json(
      { error: "Unable to complete request." },
      { status: 400 }
    );
  }

  const turnstile = await verifyTurnstileToken(parsed.data.turnstileToken, ip);
  if (!turnstile.ok) {
    return NextResponse.json(
      { error: turnstile.error || "Security verification failed." },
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
        error: `Too many failed sign-in attempts for this account. Try again in ${mins} minute${mins === 1 ? "" : "s"} or reset your password.`,
        code: "ACCOUNT_COOLDOWN",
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
    const isUnconfirmed =
      error?.code === "email_not_confirmed" ||
      /email not confirmed/i.test(error?.message || "");

    if (isUnconfirmed) {
      return NextResponse.json(
        {
          error:
            "Your email address is not verified yet. Please check your inbox or resend the verification email below.",
          code: "EMAIL_NOT_CONFIRMED",
        },
        { status: 403, headers: rateLimitHeaders(ipRl) }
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
          error: `Too many failed sign-in attempts. For your protection, please wait ${mins} minutes or use Forgot Password.`,
          code: "ACCOUNT_COOLDOWN",
        },
        { status: 429, headers: rateLimitHeaders(failedResult) }
      );
    }

    return NextResponse.json(
      { error: "Invalid email or password" },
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
      { error: "Your account is currently suspended. Please contact support." },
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
