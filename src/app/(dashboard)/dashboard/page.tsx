import Link from "next/link";
import {
  ArrowRight,
  Award,
  Bell,
  Package,
  Plus,
  ShoppingBag,
  Wallet,
} from "lucide-react";
import { requireAuth } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { formatNaira } from "@/lib/utils/currency";
import { MarkNotificationsReadButton } from "@/components/dashboard/mark-notifications-read";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function DashboardOverviewPage() {
  const session = await requireAuth("/dashboard");
  const supabase = await createServerSupabaseClient();

  const [
    { data: orders },
    { data: recentTx },
    { data: notifications },
    { count: totalOrders },
    { count: activeOrders },
  ] = await Promise.all([
    supabase
      .from("orders")
      .select("id, order_number, status, total_amount_kobo, created_at, services(name)")
      .eq("user_id", session.userId)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("wallet_transactions")
      .select("id, type, description, amount_kobo, created_at")
      .eq("user_id", session.userId)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("notifications")
      .select("id, title, message, is_read, created_at, order_id")
      .eq("user_id", session.userId)
      .eq("channel", "in_app")
      .order("created_at", { ascending: false })
      .limit(6),
    supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("user_id", session.userId),
    supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("user_id", session.userId)
      .in("status", ["submitted", "processing"]),
  ]);

  const unreadCount = (notifications || []).filter((n) => !n.is_read).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">
            Welcome back, {session.profile.full_name || "Customer"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {session.profile.role === "agent"
              ? "Agent wholesale discounts are active across your account."
              : "Manage your wallet, orders, and saved utility beneficiaries."}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" asChild>
            <Link href="/dashboard/wallet">
              <Plus className="h-4 w-4" /> Fund Wallet
            </Link>
          </Button>
          <Button asChild>
            <Link href="/services">
              <ShoppingBag className="h-4 w-4" /> Buy Service
            </Link>
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-primary text-primary-foreground border-0">
          <CardHeader className="pb-2">
            <CardDescription className="text-emerald-100 flex items-center gap-1.5">
              <Wallet className="h-4 w-4" /> Wallet Balance
            </CardDescription>
            <CardTitle className="text-2xl font-extrabold">
              {formatNaira(session.walletBalanceKobo)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Link
              href="/dashboard/wallet"
              className="text-xs font-semibold underline underline-offset-4"
            >
              Add Funds →
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Package className="h-4 w-4" /> Total Orders
            </CardDescription>
            <CardTitle className="text-2xl font-extrabold">
              {totalOrders ?? 0}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Link
              href="/dashboard/orders"
              className="text-xs text-primary font-semibold hover:underline"
            >
              View History →
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Active / Pending Jobs</CardDescription>
            <CardTitle className="text-2xl font-extrabold">
              {activeOrders ?? 0}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <span className="text-xs text-muted-foreground">
              Manual or processing orders
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Award className="h-4 w-4" /> Account Tier
            </CardDescription>
            <CardTitle className="text-2xl font-extrabold capitalize">
              {session.profile.role}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Link
              href="/dashboard/agent"
              className="text-xs text-primary font-semibold hover:underline"
            >
              {session.profile.role === "customer"
                ? "Upgrade to Agent →"
                : "View Agent Benefits →"}
            </Link>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent Orders */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Orders</CardTitle>
              <CardDescription>Your latest instant &amp; manual jobs</CardDescription>
            </div>
            <Link
              href="/dashboard/orders"
              className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
            >
              All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {!orders?.length ? (
              <p className="text-sm text-muted-foreground py-4">
                No orders yet. Pick a service to begin!
              </p>
            ) : (
              orders.map((ord) => {
                const svc = ord.services as unknown as { name: string } | null;
                return (
                  <Link
                    key={ord.id}
                    href={`/dashboard/orders/${ord.id}`}
                    className="flex items-center justify-between rounded-xl border border-border p-3 hover:bg-muted/50"
                  >
                    <div>
                      <div className="text-sm font-semibold">
                        {svc?.name || "Service"}
                      </div>
                      <div className="text-xs text-muted-foreground font-mono">
                        {ord.order_number}
                      </div>
                    </div>
                    <div className="text-right space-y-1">
                      <div className="text-sm font-bold">
                        {formatNaira(ord.total_amount_kobo)}
                      </div>
                      <Badge variant="secondary" className="capitalize">
                        {ord.status}
                      </Badge>
                    </div>
                  </Link>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-primary" /> Alerts
                {unreadCount > 0 && <Badge variant="accent">{unreadCount} new</Badge>}
              </CardTitle>
              <CardDescription>Real-time order and wallet updates</CardDescription>
            </div>
            {unreadCount > 0 && <MarkNotificationsReadButton />}
          </CardHeader>
          <CardContent className="space-y-3">
            {!notifications?.length ? (
              <p className="text-sm text-muted-foreground py-4">
                No alerts yet.
              </p>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`rounded-xl border p-3 text-sm ${
                    n.is_read ? "border-border" : "border-primary/40 bg-secondary/40"
                  }`}
                >
                  <div className="font-semibold">{n.title}</div>
                  <p className="text-xs text-muted-foreground mt-0.5">{n.message}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Wallet Activity */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent Wallet Transactions</CardTitle>
          <Link
            href="/dashboard/wallet"
            className="text-xs font-semibold text-primary hover:underline"
          >
            Full Ledger →
          </Link>
        </CardHeader>
        <CardContent className="space-y-2">
          {!recentTx?.length ? (
            <p className="text-sm text-muted-foreground py-4">
              No wallet transactions yet.
            </p>
          ) : (
            recentTx.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between border-b border-border last:border-0 py-2.5 text-sm"
              >
                <div>
                  <div className="font-medium">{tx.description}</div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(tx.created_at).toLocaleString("en-NG")}
                  </div>
                </div>
                <span
                  className={`font-bold ${
                    tx.type === "credit"
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-red-600 dark:text-red-400"
                  }`}
                >
                  {tx.type === "credit" ? "+" : "-"}
                  {formatNaira(tx.amount_kobo)}
                </span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
