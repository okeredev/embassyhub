import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import type { ProfileRecord, UserRole } from "@/types";

export interface SessionContext {
  userId: string;
  email: string;
  profile: ProfileRecord;
  walletBalanceKobo: number;
}

export async function getCurrentSessionUser(): Promise<SessionContext | null> {
  if (!isSupabaseConfigured()) return null;

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) return null;

    const [{ data: profile }, { data: wallet }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).single(),
      supabase
        .from("wallets")
        .select("balance_kobo")
        .eq("user_id", user.id)
        .single(),
    ]);

    if (!profile) return null;

    return {
      userId: user.id,
      email: user.email || profile.email,
      profile: profile as ProfileRecord,
      walletBalanceKobo: wallet?.balance_kobo ?? 0,
    };
  } catch {
    return null;
  }
}

export async function requireAuth(nextPath?: string): Promise<SessionContext> {
  const session = await getCurrentSessionUser();
  if (!session) {
    const target = nextPath
      ? `/login?next=${encodeURIComponent(nextPath)}`
      : "/login";
    redirect(target);
  }
  if (session.profile.is_suspended) {
    redirect("/login?error=suspended");
  }
  return session;
}

export async function requireRole(
  allowedRoles: UserRole[],
  nextPath?: string
): Promise<SessionContext> {
  const session = await requireAuth(nextPath);
  if (!allowedRoles.includes(session.profile.role)) {
    redirect("/dashboard?error=forbidden");
  }
  return session;
}
