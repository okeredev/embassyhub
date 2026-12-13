import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { ServicesManager } from "@/components/admin/services-manager";
import type { ServiceRecord } from "@/types";

export const dynamic = "force-dynamic";

export default async function AdminServicesPage() {
  const admin = createAdminSupabaseClient();
  const [{ data: categories }, { data: services }] = await Promise.all([
    admin
      .from("service_categories")
      .select("id, name")
      .order("sort_order", { ascending: true }),
    admin
      .from("services")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Services &amp; Pricing</h1>
        <p className="text-sm text-muted-foreground">
          Manage customer, agent &amp; cost prices, availability, VTU codes, and
          dynamic checkout form schemas.
        </p>
      </div>
      <ServicesManager
        categories={(categories as Array<{ id: string; name: string }>) || []}
        services={(services as unknown as ServiceRecord[]) || []}
      />
    </div>
  );
}
