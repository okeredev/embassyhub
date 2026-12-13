import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { formatNaira } from "@/lib/utils/currency";
import { FileDownloadButton } from "@/components/orders/file-download-button";
import { StaffJobActions } from "@/components/staff/staff-job-actions";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function StaffJobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requireRole(["staff", "admin"], `/staff/jobs/${id}`);
  const admin = createAdminSupabaseClient();

  const { data: order } = await admin
    .from("orders")
    .select(
      "*, services(name, slug), profiles!orders_user_id_fkey(full_name, email, phone), api_clients(business_name)"
    )
    .eq("id", id)
    .single();

  if (!order) notFound();

  const [{ data: files }, { data: history }] = await Promise.all([
    admin
      .from("order_files")
      .select("*")
      .eq("order_id", order.id)
      .order("created_at", { ascending: true }),
    admin
      .from("order_status_history")
      .select("*")
      .eq("order_id", order.id)
      .order("created_at", { ascending: true }),
  ]);

  const service = order.services as unknown as { name?: string } | null;
  const customer = order.profiles as unknown as {
    full_name?: string;
    email?: string;
    phone?: string;
  } | null;
  const apiClient = order.api_clients as unknown as {
    business_name?: string;
  } | null;

  const formData = (order.form_data as Record<string, unknown>) || {};
  const customerDocs = (files || []).filter(
    (f) => f.file_kind === "customer_document"
  );
  const resultFiles = (files || []).filter((f) => f.file_kind === "staff_result");

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Link
          href="/staff"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Staff Queue
        </Link>
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-2xl font-bold">{service?.name || "Manual Job"}</h1>
          <Badge className="capitalize">{order.status}</Badge>
          {order.source === "api" && (
            <Badge variant="accent">
              API: {apiClient?.business_name || "Reseller"}
            </Badge>
          )}
        </div>
        <p className="text-xs font-mono text-muted-foreground">
          {order.order_number} • Amount: {formatNaira(order.total_amount_kobo)}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Customer &amp; Submitted Fields</CardTitle>
            <CardDescription>
              {customer?.full_name} ({customer?.email} • {customer?.phone})
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <dl className="space-y-2 text-sm">
              {Object.entries(formData).map(([k, v]) => (
                <div
                  key={k}
                  className="flex justify-between gap-4 border-b border-border pb-1.5"
                >
                  <dt className="text-muted-foreground capitalize">
                    {k.replace(/_/g, " ")}
                  </dt>
                  <dd className="font-semibold text-right break-all">
                    {String(v)}
                  </dd>
                </div>
              ))}
            </dl>

            {customerDocs.length > 0 && (
              <div className="space-y-2 pt-2">
                <div className="text-xs font-semibold uppercase text-muted-foreground">
                  Customer Uploaded Documents
                </div>
                <div className="flex flex-wrap gap-2">
                  {customerDocs.map((f) => (
                    <FileDownloadButton
                      key={f.id}
                      bucket={f.storage_bucket}
                      path={f.storage_path}
                      label={`${f.document_label || "Doc"}: ${f.file_name}`}
                    />
                  ))}
                </div>
              </div>
            )}

            {resultFiles.length > 0 && (
              <div className="space-y-2 pt-2">
                <div className="text-xs font-semibold uppercase text-primary">
                  Uploaded Result Files
                </div>
                <div className="flex flex-wrap gap-2">
                  {resultFiles.map((f) => (
                    <FileDownloadButton
                      key={f.id}
                      bucket={f.storage_bucket}
                      path={f.storage_path}
                      label={f.file_name}
                    />
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <StaffJobActions
            orderId={order.id}
            currentStatus={order.status}
            initialStaffNotes={order.staff_notes || ""}
          />

          <Card>
            <CardHeader>
              <CardTitle>Status Log</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {(history || []).map((h) => (
                <div key={h.id} className="border-b border-border pb-2 last:border-0">
                  <span className="font-semibold uppercase">{h.to_status}</span> —{" "}
                  <span className="text-muted-foreground">{h.note}</span>{" "}
                  <span className="text-muted-foreground">
                    ({new Date(h.created_at).toLocaleString("en-NG")})
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
