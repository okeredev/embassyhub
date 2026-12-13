import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { registerSchema } from "@/lib/validation/schemas";
import { checkRateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/utils/ip";
import { isSupabaseConfigured } from "@/lib/env";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = await checkRateLimit(`auth:register:${ip}`, 10, 600);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many sign-up attempts. Please try again later." },
      { status: 429, headers: rateLimitHeaders(rl) }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase environment variables are not configured yet." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid sign-up details" },
      { status: 400 }
    );
  }

  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin;

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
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
    return NextResponse.json(
      { error: error.message },
      { status: 400, headers: rateLimitHeaders(rl) }
    );
  }

  const requiresEmailVerification = !data.session;

  return NextResponse.json(
    {
      success: true,
      requiresEmailVerification,
      message: requiresEmailVerification
        ? "Account created! Please check your email inbox to verify your account before signing in."
        : "Account created successfully!",
    },
    { status: 201, headers: rateLimitHeaders(rl) }
  );
}
