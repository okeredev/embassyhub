import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/env";
import { ClubKonnectVtuProvider } from "./clubkonnect";
import { SandboxVtuProvider } from "./sandbox";
import { VtpassVtuProvider } from "./vtpass";
import type { IVtuProvider } from "./types";
import type { VtuPolicySetting } from "@/types";

export async function getVtuProvider(
  forceSandbox = false
): Promise<IVtuProvider> {
  if (forceSandbox) {
    return new SandboxVtuProvider();
  }

  let selected = (process.env.VTU_PROVIDER || "sandbox") as
    | "sandbox"
    | "vtpass"
    | "clubkonnect";

  if (isSupabaseConfigured() && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      const admin = createAdminSupabaseClient();
      const { data } = await admin
        .from("settings")
        .select("value")
        .eq("key", "vtu_policy")
        .maybeSingle();
      const policy = data?.value as VtuPolicySetting | null;
      if (policy?.sandbox_mode) {
        selected = "sandbox";
      } else if (policy?.active_provider) {
        selected = policy.active_provider;
      }
    } catch {
      // Fallback to env setting
    }
  }

  switch (selected) {
    case "vtpass":
      return new VtpassVtuProvider();
    case "clubkonnect":
      return new ClubKonnectVtuProvider();
    default:
      return new SandboxVtuProvider();
  }
}
