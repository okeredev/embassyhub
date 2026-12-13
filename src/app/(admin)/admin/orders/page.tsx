import Link from "next/link";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { OrdersQueueManager } from "@/components/admin/orders-queue-manager";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; source?: string }>;
}) {
  const params = await searchParams;
  const admin = createAdminSupabaseClient();

  let query = admin
    .from("orders")
    .select(
      "id, order_number, source, is_sandbox, status, fulfilment_type, total_amount_kobo, assigned_staff_id, created_at, services(name), profiles!orders_user_id_fkey(email), api_clients(business_name)"
    )
    .order("created_at", { ascending: false })
    .limit(120);

  if (
    params.status &&
    ["submitted", "processing", "completed", "failed", "refunded"].includes(
      params.status
    )
  ) {
    query = query.eq(
      "status",
      params.status as "submitted" | "processing" | "completed" | "failed" | "refunded"
    );
  }
  if (params.source === "web" || params.source === "api") {
    query = query.eq("source", params.source);
  }

  const [{ data: orders }, { data: staffRows }] = await Promise.all([
    query,
    admin
      .from("profiles")
      .select("id, full_name, email")
      .in("role", ["staff", "admin"]),
  ]);

  const mapped = (orders || []).map((o) => ({
    id: o.id,
    order_number: o.order_number,
    source: o.source,
    is_sandbox: o.is_sandbox,
    status: o.status,
    fulfilment_type: o.fulfilment_type,
    total_amount_kobo: o.total_amount_kobo,
    assigned_staff_id: o.assigned_staff_id,
    created_at: o.created_at,
    serviceName: (o.services as unknown as { name?: string } | null)?.name || "Service",
    customerEmail:
      (o.profiles as unknown as { email?: string } | null)?.email || "",
    apiBusinessName:
      (o.api_clients as unknown as { business_name?: string } | null)
        ?.business_name || null,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Orders &amp; Jobs Queue</h1>
        <p className="text-sm text-muted-foreground">
          Monitor web and API orders, filter statuses, and assign manual jobs to
          staff.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {["all", "submitted", "processing", "completed", "refunded"].map((st) => (
          <Button
            key={st}
            size="sm"
            variant={(params.status || "all") === st ? "default" : "outline"}
            asChild
          >
            <Link
              href={
                st === "all"
                  ? "/admin/orders"
                  : `/admin/orders?status=${st}${params.source ? `&source=${params.source}` : ""}`
              }
            >
              <span className="capitalize">{st}</span>
            </Link>
          </Button>
        ))}
        {(["all", "web", "api"] as const).map((src) => (
          <Button
            key={src}
            size="sm"
            variant={(params.source || "all") === src ? "secondary" : "ghost"}
            asChild
          >
            <Link
              href={`/admin/orders?${params.status ? `status=${params.status}&` : ""}${src === "all" ? "" : `source=${src}`}`}
            >
              Source: <span className="uppercase ml-1">{src}</span>
            </Link>
          </Button>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Orders ({mapped.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <OrdersQueueManager
            orders={mapped}
            staffList={(staffRows as Array<{ id: string; full_name: string; email: string }>) || []}
          />
        </CardContent>
      </Card>
    </div>
  );
}
