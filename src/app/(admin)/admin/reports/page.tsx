import Link from "next/link";
import { Download } from "lucide-react";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { formatNaira } from "@/lib/utils/currency";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

function defaultReportDates() {
  const today = new Date();
  const thirtyDaysAgo = new Date(today.getTime() - 30 * 86400000);
  return {
    from: thirtyDaysAgo.toISOString().slice(0, 10),
    to: today.toISOString().slice(0, 10),
  };
}

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const params = await searchParams;
  const defaults = defaultReportDates();
  const from = params.from || defaults.from;
  const to = params.to || defaults.to;

  const admin = createAdminSupabaseClient();

  const [{ data: orders }, { data: deposits }] = await Promise.all([
    admin
      .from("orders")
      .select(
        "id, source, status, quantity, total_amount_kobo, cost_price_kobo, assigned_staff_id, services(name), profiles!orders_assigned_staff_id_fkey(full_name, email)"
      )
      .eq("is_sandbox", false)
      .gte("created_at", `${from}T00:00:00Z`)
      .lte("created_at", `${to}T23:59:59Z`),
    admin
      .from("funding_requests")
      .select("method, amount_kobo, status")
      .in("status", ["approved", "completed"])
      .gte("created_at", `${from}T00:00:00Z`)
      .lte("created_at", `${to}T23:59:59Z`),
  ]);

  let totalRevenue = 0;
  let totalProfit = 0;
  let apiRevenue = 0;
  let webRevenue = 0;

  const byService = new Map<
    string,
    { count: number; revenue: number; profit: number }
  >();
  const byStaff = new Map<
    string,
    { name: string; completed: number; total: number }
  >();

  for (const o of orders || []) {
    if (o.status === "refunded" || o.status === "failed") continue;
    const rev = o.total_amount_kobo;
    const profit = rev - o.cost_price_kobo * o.quantity;
    totalRevenue += rev;
    totalProfit += profit;
    if (o.source === "api") apiRevenue += rev;
    else webRevenue += rev;

    const svcName =
      (o.services as unknown as { name?: string } | null)?.name || "Service";
    const s = byService.get(svcName) || { count: 0, revenue: 0, profit: 0 };
    s.count += 1;
    s.revenue += rev;
    s.profit += profit;
    byService.set(svcName, s);

    if (o.assigned_staff_id) {
      const staffProf = o.profiles as unknown as {
        full_name?: string;
        email?: string;
      } | null;
      const st = byStaff.get(o.assigned_staff_id) || {
        name: staffProf?.full_name || staffProf?.email || "Staff",
        completed: 0,
        total: 0,
      };
      st.total += 1;
      if (o.status === "completed") st.completed += 1;
      byStaff.set(o.assigned_staff_id, st);
    }
  }

  const totalDeposits = (deposits || []).reduce(
    (sum, d) => sum + d.amount_kobo,
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Financial &amp; Operations Reports</h1>
          <p className="text-sm text-muted-foreground">
            Revenue, cost, profit, API split, deposits, and staff performance.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" asChild>
            <a
              href={`/api/admin/reports/csv?type=orders&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`}
            >
              <Download className="h-4 w-4" /> Export Orders CSV
            </a>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <a
              href={`/api/admin/reports/csv?type=deposits&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`}
            >
              <Download className="h-4 w-4" /> Export Deposits CSV
            </a>
          </Button>
        </div>
      </div>

      <form className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-card p-4">
        <div className="space-y-1">
          <Label htmlFor="r-from">From</Label>
          <Input id="r-from" name="from" type="date" defaultValue={from} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="r-to">To</Label>
          <Input id="r-to" name="to" type="date" defaultValue={to} />
        </div>
        <Button type="submit">Apply Range</Button>
        <Button variant="ghost" asChild>
          <Link href="/admin/reports">Reset</Link>
        </Button>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Total Sales</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">
            {formatNaira(totalRevenue)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Gross Profit</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold text-primary">
            {formatNaira(totalProfit)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">API vs Web Revenue</CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-1">
            <div>
              API: <strong>{formatNaira(apiRevenue)}</strong>
            </div>
            <div>
              Web: <strong>{formatNaira(webRevenue)}</strong>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Wallet Deposits</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">
            {formatNaira(totalDeposits)}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Sales &amp; Profit by Service</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Service</TableHead>
                <TableHead>Orders</TableHead>
                <TableHead>Revenue</TableHead>
                <TableHead>Profit</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from(byService.entries()).map(([name, s]) => (
                <TableRow key={name}>
                  <TableCell className="font-medium">{name}</TableCell>
                  <TableCell>{s.count}</TableCell>
                  <TableCell>{formatNaira(s.revenue)}</TableCell>
                  <TableCell className="font-semibold text-primary">
                    {formatNaira(s.profit)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Staff Performance</CardTitle>
        </CardHeader>
        <CardContent>
          {byStaff.size === 0 ? (
            <p className="text-sm text-muted-foreground">
              No assigned manual jobs in this period.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Staff Member</TableHead>
                  <TableHead>Assigned Jobs</TableHead>
                  <TableHead>Completed</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {Array.from(byStaff.values()).map((st) => (
                  <TableRow key={st.name}>
                    <TableCell className="font-medium">{st.name}</TableCell>
                    <TableCell>{st.total}</TableCell>
                    <TableCell className="font-semibold text-primary">
                      {st.completed}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
