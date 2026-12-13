import Link from "next/link";
import {
  ArrowRight,
  Building2,
  ClipboardList,
  DollarSign,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { formatNaira } from "@/lib/utils/currency";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const admin = createAdminSupabaseClient();
  const now = new Date();
  const startOfDay = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  ).toISOString();
  const startOfMonth = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)
  ).toISOString();
  const fourteenDaysAgo = new Date(
    now.getTime() - 13 * 24 * 60 * 60 * 1000
  ).toISOString();

  const [
    { data: monthOrders },
    { data: monthDeposits },
    { count: pendingJobs },
    { count: pendingTransfers },
    { count: pendingAgents },
    { count: pendingApi },
  ] = await Promise.all([
    admin
      .from("orders")
      .select("total_amount_kobo, cost_price_kobo, quantity, status, source, created_at")
      .eq("is_sandbox", false)
      .gte("created_at", startOfMonth < fourteenDaysAgo ? startOfMonth : fourteenDaysAgo),
    admin
      .from("funding_requests")
      .select("amount_kobo, status, created_at")
      .in("status", ["approved", "completed"])
      .gte("created_at", startOfMonth),
    admin
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("fulfilment_type", "manual")
      .in("status", ["submitted", "processing"]),
    admin
      .from("funding_requests")
      .select("id", { count: "exact", head: true })
      .eq("method", "bank_transfer")
      .eq("status", "pending"),
    admin
      .from("agent_applications")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
    admin
      .from("api_clients")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
  ]);

  let todaySales = 0;
  let todayProfit = 0;
  let monthSales = 0;
  let monthProfit = 0;

  const dailyBuckets = new Map<string, { sales: number; profit: number }>();
  for (let i = 13; i >= 0; i -= 1) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    dailyBuckets.set(d.toISOString().slice(0, 10), { sales: 0, profit: 0 });
  }

  for (const o of monthOrders || []) {
    if (o.status === "refunded" || o.status === "failed") continue;
    const rev = o.total_amount_kobo;
    const profit = rev - o.cost_price_kobo * o.quantity;
    if (o.created_at >= startOfDay) {
      todaySales += rev;
      todayProfit += profit;
    }
    if (o.created_at >= startOfMonth) {
      monthSales += rev;
      monthProfit += profit;
    }
    const dayKey = o.created_at.slice(0, 10);
    const bucket = dailyBuckets.get(dayKey);
    if (bucket) {
      bucket.sales += rev;
      bucket.profit += profit;
    }
  }

  const totalDepositsMonth = (monthDeposits || []).reduce(
    (sum, d) => sum + d.amount_kobo,
    0
  );

  const chartSeries = Array.from(dailyBuckets.entries());
  const maxSales = Math.max(1, ...chartSeries.map(([, v]) => v.sales));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Admin Overview</h1>
        <p className="text-sm text-muted-foreground">
          Live revenue, gross profit, deposits, and operational queues.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <DollarSign className="h-4 w-4 text-primary" /> Today&apos;s Sales
            </CardDescription>
            <CardTitle className="text-2xl font-extrabold">
              {formatNaira(todaySales)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Profit today: <strong className="text-primary">{formatNaira(todayProfit)}</strong>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <TrendingUp className="h-4 w-4 text-primary" /> This Month Sales
            </CardDescription>
            <CardTitle className="text-2xl font-extrabold">
              {formatNaira(monthSales)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Month profit: <strong className="text-primary">{formatNaira(monthProfit)}</strong>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Wallet className="h-4 w-4 text-primary" /> Month Wallet Deposits
            </CardDescription>
            <CardTitle className="text-2xl font-extrabold">
              {formatNaira(totalDepositsMonth)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Paystack + Approved Bank Transfers
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <ClipboardList className="h-4 w-4 text-accent" /> Action Required
            </CardDescription>
            <CardTitle className="text-2xl font-extrabold">
              {(pendingJobs ?? 0) + (pendingTransfers ?? 0)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs space-y-0.5">
            <div>{pendingJobs ?? 0} pending manual jobs</div>
            <div>{pendingTransfers ?? 0} pending bank transfers</div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Action Queues */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link href="/admin/transfers">
          <Card className="hover:border-primary/50 transition-colors">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold">Pending Transfers</div>
                <div className="text-2xl font-bold text-accent">
                  {pendingTransfers ?? 0}
                </div>
              </div>
              <Building2 className="h-6 w-6 text-muted-foreground" />
            </CardContent>
          </Card>
        </Link>
        <Link href="/admin/orders">
          <Card className="hover:border-primary/50 transition-colors">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold">Open Manual Jobs</div>
                <div className="text-2xl font-bold text-primary">
                  {pendingJobs ?? 0}
                </div>
              </div>
              <ArrowRight className="h-6 w-6 text-muted-foreground" />
            </CardContent>
          </Card>
        </Link>
        <Link href="/admin/users">
          <Card className="hover:border-primary/50 transition-colors">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold">Agent &amp; API Requests</div>
                <div className="text-2xl font-bold">
                  {(pendingAgents ?? 0) + (pendingApi ?? 0)}
                </div>
              </div>
              <ArrowRight className="h-6 w-6 text-muted-foreground" />
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Lightweight Mobile-Friendly 14-Day Sales Bar Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Last 14 Days Sales &amp; Profit</CardTitle>
          <CardDescription>
            Zero-dependency SVG chart for fast loading on mobile connections.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-52 flex items-end gap-1.5 sm:gap-2 pt-4">
            {chartSeries.map(([day, val]) => {
              const heightPct = Math.max(4, Math.round((val.sales / maxSales) * 100));
              return (
                <div
                  key={day}
                  className="flex-1 flex flex-col items-center gap-1.5 group"
                  title={`${day}: Sales ${formatNaira(val.sales)} | Profit ${formatNaira(val.profit)}`}
                >
                  <div className="w-full flex items-end justify-center h-40">
                    <div
                      className="w-full max-w-8 rounded-t-md bg-primary/85 group-hover:bg-primary transition-all"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-muted-foreground rotate-0 hidden sm:inline">
                    {day.slice(5)}
                  </span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
