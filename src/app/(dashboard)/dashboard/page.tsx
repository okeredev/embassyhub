import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Award,
  Bell,
  Package,
  Plus,
  ShoppingBag,
  Sparkles,
  Wallet,
} from "lucide-react";
import { requireAuth } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getCatalogueData } from "@/lib/services/catalogue";
import { getServiceImage } from "@/lib/services/images";
import { resolveServicePriceKobo } from "@/lib/pricing";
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
    { services },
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
    getCatalogueData(),
  ]);

  const unreadCount = (notifications || []).filter((n) => !n.is_read).length;
  const quickServices = services.filter((s) => s.is_available).slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Visual Glassmorphic Wallet Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-white/25 bg-[#042a1e] text-white shadow-xl">
        <Image
          src="/images/dashboard-wallet.jpg"
          alt="EmbassyHub Wallet Background"
          fill
          priority
          sizes="100vw"
          className="object-cover opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-emerald-950/90 via-emerald-950/70 to-emerald-900/45" />

        <div className="relative p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 px-3 py-1 text-xs font-medium text-emerald-100">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              Welcome back, {session.profile.full_name || "Customer"}
            </div>
            <div className="text-xs uppercase tracking-wider text-emerald-200/80 pt-1">
              Available Wallet Balance
            </div>
            <div className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              {formatNaira(session.walletBalanceKobo, { showDecimals: true })}
            </div>
            <p className="text-xs sm:text-sm text-emerald-100/80">
              {session.profile.role === "agent"
                ? "Agent wholesale discounts are active on every purchase."
                : "Fund once via Paystack or transfer to pay across all 50+ services."}
            </p>
          </div>

          <div className="glass-dark rounded-2xl p-4 flex flex-col sm:flex-row gap-3 shrink-0">
            <Button variant="accent" asChild>
              <Link href="/dashboard/wallet">
                <Plus className="h-4 w-4" /> Fund Wallet
              </Link>
            </Button>
            <Button
              variant="outline"
              className="bg-white/10 border-white/25 text-white hover:bg-white/20"
              asChild
            >
              <Link href="/services">
                <ShoppingBag className="h-4 w-4" /> Order Service
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* KPI Tiles */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Package className="h-4 w-4 text-primary" /> Total Orders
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
              View Order History →
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Wallet className="h-4 w-4 text-accent" /> Active / Pending Jobs
            </CardDescription>
            <CardTitle className="text-2xl font-extrabold">
              {activeOrders ?? 0}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <span className="text-xs text-muted-foreground">
              In queue or processing
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Award className="h-4 w-4 text-primary" /> Account Tier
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
                ? "Apply for Agent Discounts →"
                : "Manage Agent Tier →"}
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Visual Quick-Launch Services Strip */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Quick Order Services</h2>
          <Link
            href="/services"
            className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
          >
            All Services <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickServices.map((svc) => {
            const img = getServiceImage(svc);
            const price = resolveServicePriceKobo({
              service: svc,
              role: session.profile.role,
            });
            return (
              <Link
                key={svc.id}
                href={`/dashboard/orders/new?service=${svc.slug}`}
                className="group"
              >
                <Card className="overflow-hidden h-full transition-all duration-300 group-hover:-translate-y-0.5 group-hover:shadow-lg">
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
                    <Image
                      src={img}
                      alt={svc.name}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      unoptimized={img.endsWith(".svg")}
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                    <span className="absolute bottom-2 left-2.5 rounded-full bg-white/85 dark:bg-black/70 backdrop-blur-md px-2.5 py-0.5 text-xs font-bold text-primary">
                      {formatNaira(price.unitPriceKobo)}
                    </span>
                  </div>
                  <CardContent className="p-3.5">
                    <div className="text-sm font-semibold line-clamp-1 group-hover:text-primary">
                      {svc.name}
                    </div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">
                      {svc.estimated_time}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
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
                No orders yet. Pick a service above to begin!
              </p>
            ) : (
              orders.map((ord) => {
                const svc = ord.services as unknown as { name: string } | null;
                return (
                  <Link
                    key={ord.id}
                    href={`/dashboard/orders/${ord.id}`}
                    className="flex items-center justify-between rounded-xl border border-border bg-white/40 dark:bg-black/20 p-3 hover:bg-muted/50"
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
                    n.is_read
                      ? "border-border bg-white/30 dark:bg-black/15"
                      : "border-primary/40 bg-secondary/50"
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
