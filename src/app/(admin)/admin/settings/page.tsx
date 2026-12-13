import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { FALLBACK_BANNER, FALLBACK_BRAND } from "@/lib/services/fallback-catalogue";
import { DEFAULT_PAYSTACK_CONFIG } from "@/lib/payments/paystack";
import { SettingsManager } from "@/components/admin/settings-manager";
import type {
  AnnouncementBannerSetting,
  BankAccountSetting,
  BrandSetting,
  PaystackConfigSetting,
  VtuPolicySetting,
} from "@/types";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const admin = createAdminSupabaseClient();
  const { data } = await admin.from("settings").select("key, value");

  const map = new Map<string, unknown>();
  for (const row of data || []) {
    map.set(row.key, row.value);
  }

  const envStatus = {
    "Paystack Secret": Boolean(process.env.PAYSTACK_SECRET_KEY),
    "VTpass Keys": Boolean(
      process.env.VTPASS_API_KEY && process.env.VTPASS_SECRET_KEY
    ),
    "ClubKonnect Keys": Boolean(
      process.env.CLUBKONNECT_USER_ID && process.env.CLUBKONNECT_API_KEY
    ),
    "Resend Email": Boolean(process.env.RESEND_API_KEY),
    "Termii WhatsApp": Boolean(process.env.TERMII_API_KEY),
    "Meta WhatsApp Cloud": Boolean(process.env.WHATSAPP_CLOUD_ACCESS_TOKEN),
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Platform Settings</h1>
        <p className="text-sm text-muted-foreground">
          Configure bank accounts, site banner, payment fees, VTU policy, and
          notification templates.
        </p>
      </div>
      <SettingsManager
        initialBrand={(map.get("brand") as BrandSetting) || FALLBACK_BRAND}
        initialBanner={
          (map.get("announcement_banner") as AnnouncementBannerSetting) ||
          FALLBACK_BANNER
        }
        initialBanks={(map.get("bank_accounts") as BankAccountSetting[]) || []}
        initialPaystack={
          (map.get("paystack_config") as PaystackConfigSetting) ||
          DEFAULT_PAYSTACK_CONFIG
        }
        initialVtu={
          (map.get("vtu_policy") as VtuPolicySetting) || {
            active_provider: "sandbox",
            on_failure: "refund",
            sandbox_mode: true,
          }
        }
        initialTemplates={
          (map.get("notification_templates") as Record<string, string>) || {
            order_submitted: "Your order {{order_number}} ({{service_name}}) has been received.",
            order_processing: "Your order {{order_number}} is now processing.",
            order_completed: "Your order {{order_number}} is completed! {{delivery_summary}}",
            order_failed: "Your order {{order_number}} failed: {{reason}}",
            order_refunded: "Order {{order_number}} refunded ({{amount}}) to wallet.",
          }
        }
        envStatus={envStatus}
      />
    </div>
  );
}
