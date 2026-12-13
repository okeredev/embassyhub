import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export const dynamic = "force-dynamic";

export default async function ResetPasswordPage() {
  let hasRecoverySession = false;

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      hasRecoverySession = Boolean(user);
    } catch {
      hasRecoverySession = false;
    }
  }

  return <ResetPasswordForm hasRecoverySession={hasRecoverySession} />;
}
