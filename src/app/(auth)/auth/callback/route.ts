import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { sanitizeNextPath } from "@/lib/auth/redirect";
import { isSupabaseConfigured } from "@/lib/env";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const oauthError = searchParams.get("error");
  const nextPath = sanitizeNextPath(searchParams.get("next"), "/dashboard");

  if (oauthError) {
    return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
  }

  if (code && isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data.user) {
      if (nextPath !== "/reset-password") {
        const { data: profile } = await supabase
          .from("profiles")
          .select("is_suspended")
          .eq("id", data.user.id)
          .single();

        if (profile?.is_suspended) {
          await supabase.auth.signOut();
          return NextResponse.redirect(`${origin}/login?error=suspended`);
        }
      }

      return NextResponse.redirect(`${origin}${nextPath}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
