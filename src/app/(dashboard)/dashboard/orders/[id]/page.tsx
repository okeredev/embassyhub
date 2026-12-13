import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock, FileText, Printer } from "lucide-react";
import { requireAuth } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { formatNaira } from "@/lib/utils/currency";
import { FileDownloadButton } from "@/components/orders/file-download-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await requireAuth(`/dashboard/orders/${id}`);
  const supabase = await createServerSupabaseClient();

  const { data: order } = await supabase
    .from("orders")
    .select("*, services(name, slug, estimated_time)")
    .eq("id", id)
    .single();

  if (
    !order ||
    (order.user_id !== session.userId &&
      session.profile.role !== "admin" &&
      session.profile.role !== "staff")
  ) {
    notFound();
  }

  const [{ data: history }, { data: files }] = await Promise.all([
    supabase
      .from("order_status_history")
      .select("*")
      .eq("order_id", order.id)
      .order("created_at", { ascending: true }),
    supabase
      .from("order_files")
      .select("*")
      .eq("order_id", order.id)
      .order("created_at", { ascending: true }),
  ]);

  const service = order.services as unknown as {
    name: string;
    slug: string;
    estimated_time: string;
  } | null;

  const formData = (order.form_data as Record<string, unknown>) || {};
  const deliveryData = (order.delivery_data as Record<string, unknown>) || {};
  const resultFiles = (files || []).filter((f) => f.file_kind === "staff_result");
  const customerFiles = (files || []).filter(
    (f) => f.file_kind === "customer_document"
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/dashboard/orders"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" /> All Orders
          </Link>
          <h1 className="text-2xl font-bold flex items-center gap-2 flex-wrap">
            <span>{service?.name || "Order"}</span>
            <Badge className="capitalize">{order.status}</Badge>
          </h1>
          <p className="text-xs font-mono text-muted-foreground">
            Order #{order.order_number} • {new Date(order.created_at).toLocaleString("en-NG")}
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link href={`/dashboard/orders/${order.id}/receipt`}>
            <Printer className="h-4 w-4" /> Receipt / Print PDF
          </Link>
        </Button>
      </div>

      {/* Delivered PIN / Token / Result Output */}
      {Object.keys(deliveryData).length > 0 && (
        <Card className="border-emerald-300 bg-secondary/40">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-primary">
              <CheckCircle2 className="h-5 w-5" /> Delivered Output / PIN / Token
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {Object.entries(deliveryData).map(([k, v]) => (
              <div
                key={k}
                className="rounded-xl border border-border bg-card p-3 space-y-0.5"
              >
                <div className="text-xs uppercase text-muted-foreground">
                  {k.replace(/_/g, " ")}
                </div>
                <div className="font-mono text-sm font-bold break-all">
                  {typeof v === "object" ? JSON.stringify(v) : String(v)}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Result Files uploaded by Staff */}
      {resultFiles.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Completed Result Files</CardTitle>
            <CardDescription>
              Download official slips, certificates, or processed documents.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            {resultFiles.map((f) => (
              <FileDownloadButton
                key={f.id}
                bucket={f.storage_bucket}
                path={f.storage_path}
                label={f.file_name}
              />
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Order Timeline */}
        <Card>
          <CardHeader>
            <CardTitle>Order Timeline</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-4">
              {(history || []).map((step) => (
                <li key={step.id} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                    <Clock className="h-3.5 w-3.5" />
                  </span>
                  <div className="space-y-0.5">
                    <div className="text-sm font-semibold capitalize">
                      {step.to_status}
                    </div>
                    {step.note && (
                      <p className="text-xs text-muted-foreground">{step.note}</p>
                    )}
                    <p className="text-[11px] text-muted-foreground">
                      {new Date(step.created_at).toLocaleString("en-NG")}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>

        {/* Submitted Details & Documents */}
        <Card>
          <CardHeader>
            <CardTitle>Order Details</CardTitle>
            <CardDescription>
              Total Paid: <strong>{formatNaira(order.total_amount_kobo)}</strong> (Qty:{" "}
              {order.quantity})
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {order.staff_notes && (
              <div className="rounded-xl bg-muted p-3 text-xs">
                <strong>Operator Note:</strong> {order.staff_notes}
              </div>
            )}
            {order.failure_reason && (
              <div className="rounded-xl bg-red-50 dark:bg-red-950/40 p-3 text-xs text-destructive">
                <strong>Reason:</strong> {order.failure_reason}
              </div>
            )}
            <dl className="grid grid-cols-1 gap-2 text-sm">
              {Object.entries(formData).map(([k, v]) => (
                <div
                  key={k}
                  className="flex justify-between gap-4 border-b border-border pb-1.5"
                >
                  <dt className="text-muted-foreground capitalize">
                    {k.replace(/_/g, " ")}
                  </dt>
                  <dd className="font-medium text-right break-all">{String(v)}</dd>
                </div>
              ))}
            </dl>

            {customerFiles.length > 0 && (
              <div className="space-y-2 pt-2">
                <div className="text-xs font-semibold flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5" /> Your Uploaded Documents
                </div>
                <div className="flex flex-wrap gap-2">
                  {customerFiles.map((f) => (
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
      </div>
    </div>
  );
}
