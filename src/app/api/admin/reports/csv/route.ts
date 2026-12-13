import { NextResponse, type NextRequest } from "next/server";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { toCsvString } from "@/lib/utils/csv";

export async function GET(request: NextRequest) {
  const session = await getCurrentSessionUser();
  if (!session || session.profile.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const type = request.nextUrl.searchParams.get("type") || "orders";
  const from = request.nextUrl.searchParams.get("from");
  const to = request.nextUrl.searchParams.get("to");

  const admin = createAdminSupabaseClient();

  if (type === "deposits") {
    let q = admin
      .from("funding_requests")
      .select("reference, method, amount_kobo, fee_kobo, status, created_at, profiles(full_name, email)")
      .order("created_at", { ascending: false })
      .limit(2000);
    if (from) q = q.gte("created_at", `${from}T00:00:00Z`);
    if (to) q = q.lte("created_at", `${to}T23:59:59Z`);

    const { data } = await q;
    const csv = toCsvString(
      ["Reference", "Method", "Customer", "Email", "Amount (NGN)", "Fee (NGN)", "Status", "Date"],
      (data || []).map((r) => {
        const p = r.profiles as unknown as { full_name?: string; email?: string } | null;
        return [
          r.reference,
          r.method,
          p?.full_name || "",
          p?.email || "",
          (r.amount_kobo / 100).toFixed(2),
          (r.fee_kobo / 100).toFixed(2),
          r.status,
          r.created_at,
        ];
      })
    );

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="deposits-report.csv"`,
      },
    });
  }

  let q = admin
    .from("orders")
    .select("order_number, source, status, fulfilment_type, quantity, total_amount_kobo, cost_price_kobo, is_sandbox, created_at, services(name), profiles!orders_user_id_fkey(full_name, email)")
    .eq("is_sandbox", false)
    .order("created_at", { ascending: false })
    .limit(2000);

  if (from) q = q.gte("created_at", `${from}T00:00:00Z`);
  if (to) q = q.lte("created_at", `${to}T23:59:59Z`);

  const { data } = await q;
  const csv = toCsvString(
    ["Order #", "Service", "Customer", "Email", "Source", "Type", "Status", "Revenue (NGN)", "Cost (NGN)", "Profit (NGN)", "Date"],
    (data || []).map((o) => {
      const svc = o.services as unknown as { name?: string } | null;
      const prof = o.profiles as unknown as { full_name?: string; email?: string } | null;
      const costTotal = o.cost_price_kobo * o.quantity;
      const profit = o.status === "refunded" ? 0 : o.total_amount_kobo - costTotal;
      const revenue = o.status === "refunded" ? 0 : o.total_amount_kobo;
      return [
        o.order_number,
        svc?.name || "",
        prof?.full_name || "",
        prof?.email || "",
        o.source,
        o.fulfilment_type,
        o.status,
        (revenue / 100).toFixed(2),
        (costTotal / 100).toFixed(2),
        (profit / 100).toFixed(2),
        o.created_at,
      ];
    })
  );

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="orders-profit-report.csv"`,
    },
  });
}
