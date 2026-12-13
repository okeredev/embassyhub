import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { registerSchema } from "@/lib/validation/schemas";
import { checkRateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import {
  AUTH_LIMITS,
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
    `auth:register:ip:${ip}`,
    AUTH_LIMITS.registerIpMax,
    AUTH_LIMITS.registerIpWindowSec
  );
  if (!ipRl.allowed) {
    return NextResponse.json(
      {
        error: "Too many sign-up attempts from this network. Please wait a few minutes.",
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

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] || "form");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || "Please check all highlighted sign-up fields.",
        code: "VALIDATION_ERROR",
        fieldErrors,
      },
      { status: 400 }
    );
  }

  if (isHoneypotTriggered(parsed.data.website)) {
    return NextResponse.json(
      { error: "Unable to process registration.", code: "BOT_DETECTED" },
      { status: 400 }
    );
  }

  const turnstile = await verifyTurnstileToken(parsed.data.turnstileToken, ip);
  if (!turnstile.ok) {
    return NextResponse.json(
      {
        error: turnstile.error || "Human verification failed. Please retry.",
        code: "TURNSTILE_FAILED",
      },
      { status: 400 }
    );
  }

  const email = normalizeEmail(parsed.data.email);
  const emailRl = await checkRateLimit(
    `auth:register:email:${hashAuthIdentifier(email)}`,
    AUTH_LIMITS.registerEmailMax,
    AUTH_LIMITS.registerEmailWindowSec
  );
  if (!emailRl.allowed) {
    return NextResponse.json(
      {
        error: "Please wait a few minutes before retrying with this email address.",
        code: "RATE_LIMITED",
      },
      { status: 429, headers: rateLimitHeaders(emailRl) }
    );
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin;

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${appUrl}/auth/callback?next=/dashboard`,
      data: {
        full_name: parsed.data.fullName,
        phone: parsed.data.phone,
      },
    },
  });

  if (error) {
    const msg = error.message.toLowerCase();
    // Neutral response when an email is already registered to prevent account enumeration
    if (msg.includes("already") || msg.includes("registered")) {
      return NextResponse.json(
        {
          success: true,
          requiresEmailVerification: true,
          message:
            "Check your email inbox (and spam folder) to verify your account. If you already registered earlier, try signing in or resetting your password.",
        },
        { status: 201, headers: rateLimitHeaders(ipRl) }
      );
    }

    if (error.status === 429 || msg.includes("rate limit")) {
      return NextResponse.json(
        {
          error:
            "Email delivery rate limit reached. Connect Resend SMTP in Supabase or wait a few minutes before trying again.",
          code: "EMAIL_RATE_LIMIT",
        },
        { status: 429, headers: rateLimitHeaders(ipRl) }
      );
    }

    return NextResponse.json(
      { error: error.message, code: "SIGNUP_ERROR" },
      { status: 400, headers: rateLimitHeaders(ipRl) }
    );
  }

  if (data.session) {
    return NextResponse.json(
      {
        success: true,
        requiresEmailVerification: false,
        message: "Account created successfully! Redirecting to your dashboard...",
      },
      { status: 201, headers: rateLimitHeaders(ipRl) }
    );
  }

  return NextResponse.json(
    {
      success: true,
      requiresEmailVerification: true,
      message:
        "Check your email inbox (and spam folder) to verify your account. If you already registered earlier, try signing in or resetting your password.",
    },
    { status: 201, headers: rateLimitHeaders(ipRl) }
  );
}
