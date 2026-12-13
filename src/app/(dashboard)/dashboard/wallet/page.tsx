import Image from "next/image";
import { ArrowDownLeft, ArrowUpRight, Wallet } from "lucide-react";
import { requireAuth } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getBankAccountsConfig, getPaystackConfig } from "@/lib/wallet";
import { formatNaira } from "@/lib/utils/currency";
import { WalletFundingPanel } from "@/components/wallet/wallet-funding-panel";
import { Badge } from "@/components/ui/badge";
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

export default async function WalletPage({
  searchParams,
}: {
  searchParams: Promise<{ paystack_ref?: string }>;
}) {
  const params = await searchParams;
  const [session, paystackConfig, bankAccounts, supabase] = await Promise.all([
    requireAuth("/dashboard/wallet"),
    getPaystackConfig(),
    getBankAccountsConfig(),
    createServerSupabaseClient(),
  ]);

  const [{ data: transactions }, { data: fundingRequests }] = await Promise.all([
    supabase
      .from("wallet_transactions")
      .select("*")
      .eq("user_id", session.userId)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("funding_requests")
      .select("*")
      .eq("user_id", session.userId)
      .order("created_at", { ascending: false })
      .limit(15),
  ]);

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl border border-white/25 bg-[#042a1e] text-white shadow-xl p-6 sm:p-8">
        <Image
          src="/images/dashboard-wallet.jpg"
          alt="Wallet Balance Backdrop"
          fill
          priority
          sizes="100vw"
          className="object-cover opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-emerald-950/90 via-emerald-950/70 to-emerald-900/45" />
        <div className="relative space-y-1.5">
          <div className="text-sm font-medium text-emerald-100 flex items-center gap-2">
            <Wallet className="h-4 w-4 text-amber-400" /> Available Wallet Balance
          </div>
          <div className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            {formatNaira(session.walletBalanceKobo, { showDecimals: true })}
          </div>
          <p className="text-xs text-emerald-100/80">
            Protected by immutable double-entry wallet ledger
          </p>
        </div>
      </div>

      <WalletFundingPanel
        paystackConfig={paystackConfig}
        bankAccounts={bankAccounts}
        paystackRefToVerify={params.paystack_ref}
      />

      <Card>
        <CardHeader>
          <CardTitle>Recent Funding Requests</CardTitle>
        </CardHeader>
        <CardContent>
          {!fundingRequests?.length ? (
            <p className="text-sm text-muted-foreground py-4">
              No wallet deposits submitted yet.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Reference</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {fundingRequests.map((req) => (
                  <TableRow key={req.id}>
                    <TableCell className="font-mono text-xs">{req.reference}</TableCell>
                    <TableCell className="capitalize">
                      {req.method.replace("_", " ")}
                    </TableCell>
                    <TableCell className="font-semibold">
                      {formatNaira(req.amount_kobo)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          req.status === "completed" || req.status === "approved"
                            ? "success"
                            : req.status === "rejected" || req.status === "failed"
                              ? "destructive"
                              : "accent"
                        }
                      >
                        {req.status}
                      </Badge>
                      {req.rejection_reason && (
                        <p className="text-xs text-destructive mt-1">
                          {req.rejection_reason}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(req.created_at).toLocaleString("en-NG")}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Wallet Ledger History</CardTitle>
        </CardHeader>
        <CardContent>
          {!transactions?.length ? (
            <p className="text-sm text-muted-foreground py-4">
              No wallet transactions yet.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Balance After</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((tx) => (
                  <TableRow key={tx.id}>
                    <TableCell>
                      <span
                        className={`inline-flex items-center gap-1 font-semibold text-xs ${
                          tx.type === "credit"
                            ? "text-emerald-700 dark:text-emerald-400"
                            : "text-red-700 dark:text-red-400"
                        }`}
                      >
                        {tx.type === "credit" ? (
                          <ArrowDownLeft className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        )}
                        {tx.type.toUpperCase()}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm font-medium">{tx.description}</div>
                      <div className="text-xs text-muted-foreground font-mono">
                        {tx.reference}
                      </div>
                    </TableCell>
                    <TableCell className="font-semibold">
                      {tx.type === "credit" ? "+" : "-"}
                      {formatNaira(tx.amount_kobo)}
                    </TableCell>
                    <TableCell className="text-sm">
                      {formatNaira(tx.balance_after_kobo)}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(tx.created_at).toLocaleString("en-NG")}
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
