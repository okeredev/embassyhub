import Link from "next/link";
import { Plus } from "lucide-react";
import { requireAuth } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { formatNaira } from "@/lib/utils/currency";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

export function statusBadgeVariant(status: string) {
  switch (status) {
    case "completed":
      return "success";
    case "processing":
      return "accent";
    case "failed":
    case "refunded":
      return "destructive";
    default:
      return "secondary";
  }
}

export default async function OrdersListPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  const session = await requireAuth("/dashboard/orders");
  const supabase = await createServerSupabaseClient();

  let query = supabase
    .from("orders")
    .select("*, services(name, slug)")
    .eq("user_id", session.userId)
    .order("created_at", { ascending: false })
    .limit(50);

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

  const { data: orders } = await query;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">My Orders</h1>
          <p className="text-sm text-muted-foreground">
            Track manual jobs, download results, and copy delivered PINs.
          </p>
        </div>
        <Button asChild>
          <Link href="/services">
            <Plus className="h-4 w-4" /> New Order
          </Link>
        </Button>
      </div>

      <div className="flex gap-2 flex-wrap">
        {["all", "submitted", "processing", "completed", "refunded"].map((st) => (
          <Button
            key={st}
            size="sm"
            variant={
              (params.status || "all") === st ? "default" : "outline"
            }
            asChild
          >
            <Link
              href={st === "all" ? "/dashboard/orders" : `/dashboard/orders?status=${st}`}
            >
              <span className="capitalize">{st}</span>
            </Link>
          </Button>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Order History</CardTitle>
        </CardHeader>
        <CardContent>
          {!orders?.length ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              No orders found. Browse services to place your first order.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order #</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => {
                  const svc = order.services as unknown as {
                    name: string;
                    slug: string;
                  } | null;
                  return (
                    <TableRow key={order.id}>
                      <TableCell className="font-mono text-xs font-semibold">
                        {order.order_number}
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{svc?.name || "Service"}</div>
                        <div className="text-xs text-muted-foreground capitalize">
                          {order.fulfilment_type} • {order.source}
                          {order.is_sandbox ? " (sandbox)" : ""}
                        </div>
                      </TableCell>
                      <TableCell className="font-semibold">
                        {formatNaira(order.total_amount_kobo)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusBadgeVariant(order.status)}>
                          {order.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {new Date(order.created_at).toLocaleString("en-NG")}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" variant="outline" asChild>
                          <Link href={`/dashboard/orders/${order.id}`}>
                            Track / View
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
