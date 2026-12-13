import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { resendVerificationSchema } from "@/lib/validation/schemas";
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
    `auth:resend:ip:${ip}`,
    AUTH_LIMITS.resendIpMax,
    AUTH_LIMITS.resendIpWindowSec
  );
  if (!ipRl.allowed) {
    return NextResponse.json(
      { error: "Too many verification email requests. Please wait a few minutes." },
      { status: 429, headers: rateLimitHeaders(ipRl) }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Authentication backend is not configured yet in .env.local." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = resendVerificationSchema.safeParse(body);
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
    `auth:resend:email:${hashAuthIdentifier(email)}`,
    AUTH_LIMITS.resendEmailMax,
    AUTH_LIMITS.resendEmailWindowSec
  );
  if (!emailRl.allowed) {
    return NextResponse.json(
      { error: "Verification link already sent recently. Please check spam or wait a few minutes." },
      { status: 429, headers: rateLimitHeaders(emailRl) }
    );
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin;
  const supabase = await createServerSupabaseClient();

  await supabase.auth.resend({
    type: "signup",
    email,
    options: {
      emailRedirectTo: `${appUrl}/auth/callback?next=/dashboard`,
    },
  });

  return NextResponse.json(
    {
      success: true,
      message:
        "If an unverified account matches that email, a fresh verification link is on its way. Remember to check spam/promotions.",
    },
    { headers: rateLimitHeaders(ipRl) }
  );
}
