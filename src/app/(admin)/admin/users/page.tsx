import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { UsersManager } from "@/components/admin/users-manager";
import type { AgentTierRecord, UserRole } from "@/types";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const admin = createAdminSupabaseClient();

  const [
    { data: profiles },
    { data: wallets },
    { data: tiers },
    { data: agentApps },
    { data: apiClients },
  ] = await Promise.all([
    admin.from("profiles").select("*").order("created_at", { ascending: false }).limit(200),
    admin.from("wallets").select("user_id, balance_kobo"),
    admin.from("agent_tiers").select("*").order("discount_value"),
    admin
      .from("agent_applications")
      .select("*, profiles!agent_applications_user_id_fkey(full_name, email)")
      .order("created_at", { ascending: false }),
    admin
      .from("api_clients")
      .select("*, profiles!api_clients_user_id_fkey(email)")
      .order("created_at", { ascending: false }),
  ]);

  const walletMap = new Map(
    (wallets || []).map((w) => [w.user_id, w.balance_kobo])
  );

  const users = (profiles || []).map((p) => ({
    id: p.id,
    email: p.email,
    full_name: p.full_name,
    phone: p.phone,
    role: p.role as UserRole,
    agent_tier_id: p.agent_tier_id,
    is_suspended: p.is_suspended,
    balance_kobo: walletMap.get(p.id) ?? 0,
  }));

  const mappedApps = (agentApps || []).map((a) => {
    const prof = a.profiles as unknown as {
      full_name?: string;
      email?: string;
    } | null;
    return {
      id: a.id,
      user_id: a.user_id,
      business_name: a.business_name,
      business_address: a.business_address,
      expected_monthly_volume: a.expected_monthly_volume,
      reason: a.reason,
      status: a.status,
      userEmail: prof?.email || "",
      userName: prof?.full_name || "User",
    };
  });

  const mappedApi = (apiClients || []).map((c) => {
    const prof = c.profiles as unknown as { email?: string } | null;
    return {
      id: c.id,
      user_id: c.user_id,
      business_name: c.business_name,
      website_url: c.website_url,
      use_case: c.use_case,
      status: c.status,
      price_tier: c.price_tier,
      custom_discount_percent: c.custom_discount_percent,
      rate_limit_per_minute: c.rate_limit_per_minute,
      userEmail: prof?.email || "",
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Users, Wallets &amp; Approvals</h1>
        <p className="text-sm text-muted-foreground">
          Manage user roles, manual wallet adjustments, agent upgrades, and
          reseller API applications.
        </p>
      </div>
      <UsersManager
        users={users}
        tiers={(tiers as AgentTierRecord[]) || []}
        agentApplications={mappedApps}
        apiClients={mappedApi}
      />
    </div>
  );
}
