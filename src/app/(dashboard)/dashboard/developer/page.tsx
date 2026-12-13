import Link from "next/link";
import { BookOpen } from "lucide-react";
import { requireAuth } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { DeveloperPortalClient } from "@/components/developer/developer-portal-client";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function DeveloperDashboardPage() {
  const session = await requireAuth("/dashboard/developer");
  const admin = createAdminSupabaseClient();

  const { data: client } = await admin
    .from("api_clients")
    .select("*")
    .eq("user_id", session.userId)
    .maybeSingle();

  let keys: never[] = [];
  let webhooks: never[] = [];
  let deliveries: never[] = [];
  let requestLogs: never[] = [];
  let apiOrders: Array<{
    id: string;
    order_number: string;
    client_reference: string | null;
    status: string;
    is_sandbox: boolean;
    total_amount_kobo: number;
    created_at: string;
    serviceName: string;
  }> = [];

  if (client) {
    const [kRes, wRes, dRes, lRes, oRes] = await Promise.all([
      admin
        .from("api_keys")
        .select("id, name, environment, key_prefix, scopes, ip_whitelist, is_active, last_used_at, created_at")
        .eq("api_client_id", client.id)
        .order("created_at", { ascending: false }),
      admin
        .from("webhook_endpoints")
        .select("id, url, events, is_active, created_at")
        .eq("api_client_id", client.id)
        .order("created_at", { ascending: false }),
      admin
        .from("webhook_deliveries")
        .select("id, event_type, status, attempt_count, response_status, response_body, created_at")
        .eq("api_client_id", client.id)
        .order("created_at", { ascending: false })
        .limit(40),
      admin
        .from("api_request_logs")
        .select("id, method, path, status_code, latency_ms, environment, error_code, created_at")
        .eq("api_client_id", client.id)
        .order("created_at", { ascending: false })
        .limit(50),
      admin
        .from("orders")
        .select("id, order_number, client_reference, status, is_sandbox, total_amount_kobo, created_at, services(name)")
        .eq("api_client_id", client.id)
        .order("created_at", { ascending: false })
        .limit(40),
    ]);

    keys = (kRes.data as never[]) || [];
    webhooks = (wRes.data as never[]) || [];
    deliveries = (dRes.data as never[]) || [];
    requestLogs = (lRes.data as never[]) || [];
    apiOrders = (oRes.data || []).map((o) => ({
      id: o.id,
      order_number: o.order_number,
      client_reference: o.client_reference,
      status: o.status,
      is_sandbox: o.is_sandbox,
      total_amount_kobo: o.total_amount_kobo,
      created_at: o.created_at,
      serviceName:
        (o.services as unknown as { name?: string } | null)?.name || "Service",
    }));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Developer &amp; Reseller API</h1>
          <p className="text-sm text-muted-foreground">
            Manage live/sandbox Bearer keys, HMAC-SHA256 webhooks, and usage
            logs.
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/developers">
            <BookOpen className="h-4 w-4" /> View OpenAPI 3 Docs
          </Link>
        </Button>
      </div>

      <DeveloperPortalClient
        client={client as never}
        keys={keys}
        webhooks={webhooks}
        deliveries={deliveries}
        requestLogs={requestLogs}
        apiOrders={apiOrders}
      />
    </div>
  );
}
