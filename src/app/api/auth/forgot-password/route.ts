import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { forgotPasswordSchema } from "@/lib/validation/schemas";
import { checkRateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/utils/ip";
import { isSupabaseConfigured } from "@/lib/env";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = await checkRateLimit(`auth:forgot:${ip}`, 8, 600);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many reset requests. Please try again in a few minutes." },
      { status: 429, headers: rateLimitHeaders(rl) }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid email" },
      { status: 400 }
    );
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin;
  const supabase = await createServerSupabaseClient();

  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${appUrl}/auth/callback?next=/reset-password`,
  });

  // Always return neutral success message to avoid account enumeration
  return NextResponse.json(
    {
      success: true,
      message:
        "If an account exists for that email, a password reset link has been sent.",
    },
    { headers: rateLimitHeaders(rl) }
  );
}
