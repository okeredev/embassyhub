import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { forgotPasswordSchema } from "@/lib/validation/schemas";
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
    `auth:forgot:ip:${ip}`,
    AUTH_LIMITS.forgotIpMax,
    AUTH_LIMITS.forgotIpWindowSec
  );
  if (!ipRl.allowed) {
    return NextResponse.json(
      {
        error: "Too many reset requests. Please try again in a few minutes.",
        code: "RATE_LIMITED",
      },
      { status: 429, headers: rateLimitHeaders(ipRl) }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Authentication backend is not connected yet. Add your free Supabase URL and keys in .env.local.",
        code: "AUTH_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Enter a valid email address." },
      { status: 400 }
    );
  }

  if (isHoneypotTriggered(parsed.data.website)) {
    return NextResponse.json(
      { error: "Unable to process request." },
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
  const emailRl = await checkRateLimit(
    `auth:forgot:email:${hashAuthIdentifier(email)}`,
    AUTH_LIMITS.forgotEmailMax,
    AUTH_LIMITS.forgotEmailWindowSec
  );
  if (!emailRl.allowed) {
    return NextResponse.json(
      { error: "Please wait a few minutes before requesting another reset link." },
      { status: 429, headers: rateLimitHeaders(emailRl) }
    );
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin;
  const supabase = await createServerSupabaseClient();

  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${appUrl}/auth/callback?next=/reset-password`,
  });

  return NextResponse.json(
    {
      success: true,
      message:
        "If an account exists for that email, a password reset link has been sent.",
    },
    { headers: rateLimitHeaders(ipRl) }
  );
}
