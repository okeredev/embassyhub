import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { requireAuth } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getPublicSettings } from "@/lib/services/catalogue";
import { formatNaira } from "@/lib/utils/currency";
import { PrintReceiptButton } from "@/components/orders/print-receipt-button";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function OrderReceiptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [session, { brand }, supabase] = await Promise.all([
    requireAuth(`/dashboard/orders/${id}/receipt`),
    getPublicSettings(),
    createServerSupabaseClient(),
  ]);

  const { data: order } = await supabase
    .from("orders")
    .select("*, services(name, slug)")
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

  const service = order.services as unknown as { name: string } | null;
  const deliveryData = (order.delivery_data as Record<string, unknown>) || {};
  const formData = (order.form_data as Record<string, unknown>) || {};

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="no-print flex items-center justify-between gap-3">
        <Link
          href={`/dashboard/orders/${order.id}`}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Order
        </Link>
        <PrintReceiptButton />
      </div>

      <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex items-start justify-between border-b border-border pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-bold text-xl text-primary">
              <ShieldCheck className="h-6 w-6" />
              <span>{brand.name}</span>
            </div>
            <p className="text-xs text-muted-foreground">{brand.address}</p>
            <p className="text-xs text-muted-foreground">
              {brand.support_email} • {brand.support_phone}
            </p>
          </div>
          <div className="text-right space-y-1">
            <div className="text-xs uppercase text-muted-foreground">
              Official Receipt
            </div>
            <div className="font-mono text-sm font-bold">{order.order_number}</div>
            <Badge className="capitalize">{order.status}</Badge>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <div className="text-xs text-muted-foreground">Customer</div>
            <div className="font-semibold">
              {session.profile.full_name || session.email}
            </div>
            <div className="text-xs text-muted-foreground">{session.email}</div>
          </div>
          <div className="text-right">
            <div className="text-xs text-muted-foreground">Date Issued</div>
            <div className="font-medium">
              {new Date(order.created_at).toLocaleString("en-NG")}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/60">
              <tr>
                <th className="p-3 text-left font-semibold">Service</th>
                <th className="p-3 text-right font-semibold">Qty</th>
                <th className="p-3 text-right font-semibold">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-border">
                <td className="p-3 font-medium">
                  {service?.name || "Digital Service"}
                </td>
                <td className="p-3 text-right">{order.quantity}</td>
                <td className="p-3 text-right font-semibold">
                  {formatNaira(order.total_amount_kobo, { showDecimals: true })}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {Object.keys(formData).length > 0 && (
          <div className="space-y-1.5 text-xs">
            <div className="font-semibold uppercase text-muted-foreground">
              Submitted Parameters
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {Object.entries(formData).map(([k, v]) => (
                <div key={k} className="rounded-lg bg-muted/40 p-2">
                  <span className="text-muted-foreground capitalize">
                    {k.replace(/_/g, " ")}:
                  </span>{" "}
                  <span className="font-medium">{String(v)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {Object.keys(deliveryData).length > 0 && (
          <div className="space-y-1.5 text-xs">
            <div className="font-semibold uppercase text-primary">
              Delivered PINs / Tokens
            </div>
            <div className="rounded-xl border border-emerald-200 bg-secondary/40 p-3 space-y-1">
              {Object.entries(deliveryData).map(([k, v]) => (
                <div key={k} className="font-mono">
                  <strong>{k.replace(/_/g, " ")}:</strong>{" "}
                  {typeof v === "object" ? JSON.stringify(v) : String(v)}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="border-t border-border pt-4 text-center text-xs text-muted-foreground">
          Thank you for choosing {brand.name}. Keep this receipt for your records.
        </div>
      </div>
    </div>
  );
}
