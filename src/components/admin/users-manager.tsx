"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Search, Wallet } from "lucide-react";
import { formatNaira } from "@/lib/utils/currency";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { AgentTierRecord, UserRole } from "@/types";

interface UserRow {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  role: UserRole;
  agent_tier_id: string | null;
  is_suspended: boolean;
  balance_kobo: number;
}

interface AgentAppRow {
  id: string;
  user_id: string;
  business_name: string;
  business_address: string;
  expected_monthly_volume: string | null;
  reason: string;
  status: string;
  userEmail: string;
  userName: string;
}

interface ApiClientRow {
  id: string;
  user_id: string;
  business_name: string;
  website_url: string | null;
  use_case: string;
  status: string;
  price_tier: "customer" | "agent" | "custom";
  custom_discount_percent: number | null;
  rate_limit_per_minute: number;
  userEmail: string;
}

export function UsersManager({
  users,
  tiers,
  agentApplications,
  apiClients,
}: {
  users: UserRow[];
  tiers: AgentTierRecord[];
  agentApplications: AgentAppRow[];
  apiClients: ApiClientRow[];
}) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [walletUser, setWalletUser] = React.useState<UserRow | null>(null);
  const [txType, setTxType] = React.useState<"credit" | "debit">("credit");
  const [amountNaira, setAmountNaira] = React.useState("1000");
  const [adjReason, setAdjReason] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const filteredUsers = users.filter((u) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      u.email.toLowerCase().includes(q) ||
      u.full_name.toLowerCase().includes(q) ||
      u.phone.toLowerCase().includes(q)
    );
  });

  async function updateUser(
    userId: string,
    role: UserRole,
    isSuspended: boolean,
    agentTierId: string | null
  ) {
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update_user",
        userId,
        role,
        isSuspended,
        agentTierId,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Failed to update user");
      return;
    }
    toast.success("User updated");
    router.refresh();
  }

  async function handleWalletAdjustment(e: React.FormEvent) {
    e.preventDefault();
    if (!walletUser) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "wallet_adjustment",
          userId: walletUser.id,
          txType,
          amountNaira: Number(amountNaira),
          reason: adjReason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Adjustment failed");
        return;
      }
      toast.success("Wallet adjusted & audit logged");
      setWalletUser(null);
      setAdjReason("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function reviewAgent(
    applicationId: string,
    decision: "approved" | "rejected",
    assignedTierId?: string
  ) {
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "review_agent_application",
        applicationId,
        decision,
        assignedTierId: assignedTierId || tiers[0]?.id || null,
      }),
    });
    if (res.ok) {
      toast.success(`Agent application ${decision}`);
      router.refresh();
    }
  }

  async function updateApiClient(
    client: ApiClientRow,
    patch: Partial<ApiClientRow>
  ) {
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "review_api_client",
        apiClientId: client.id,
        status: patch.status || client.status,
        priceTier: patch.price_tier || client.price_tier,
        customDiscountPercent:
          patch.custom_discount_percent ?? client.custom_discount_percent,
        rateLimitPerMinute:
          patch.rate_limit_per_minute ?? client.rate_limit_per_minute,
      }),
    });
    if (res.ok) {
      toast.success("API client updated");
      router.refresh();
    } else {
      toast.error("Update failed");
    }
  }

  return (
    <Tabs defaultValue="users" className="space-y-4">
      <TabsList>
        <TabsTrigger value="users">All Users ({users.length})</TabsTrigger>
        <TabsTrigger value="agents">
          Agent Applications (
          {agentApplications.filter((a) => a.status === "pending").length})
        </TabsTrigger>
        <TabsTrigger value="api">
          API Clients ({apiClients.length})
        </TabsTrigger>
      </TabsList>

      <TabsContent value="users" className="space-y-4">
        <div className="relative max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, email, or phone..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        <Card>
          <CardContent className="p-4 space-y-3">
            {filteredUsers.map((u) => (
              <div
                key={u.id}
                className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-xl border border-border p-4"
              >
                <div className="space-y-1">
                  <div className="font-semibold flex items-center gap-2 flex-wrap">
                    <span>{u.full_name || "Unnamed User"}</span>
                    <Badge variant="outline" className="capitalize">
                      {u.role}
                    </Badge>
                    {u.is_suspended && <Badge variant="destructive">Suspended</Badge>}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {u.email} • {u.phone || "No phone"} • Wallet:{" "}
                    <strong className="text-foreground">
                      {formatNaira(u.balance_kobo)}
                    </strong>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Select
                    className="w-32"
                    value={u.role}
                    onChange={(e) =>
                      updateUser(
                        u.id,
                        e.target.value as UserRole,
                        u.is_suspended,
                        u.agent_tier_id
                      )
                    }
                  >
                    <option value="customer">Customer</option>
                    <option value="agent">Agent</option>
                    <option value="staff">Staff</option>
                    <option value="admin">Admin</option>
                  </Select>

                  {u.role === "agent" && (
                    <Select
                      className="w-36"
                      value={u.agent_tier_id || ""}
                      onChange={(e) =>
                        updateUser(
                          u.id,
                          u.role,
                          u.is_suspended,
                          e.target.value || null
                        )
                      }
                    >
                      <option value="">Default Tier</option>
                      {tiers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </Select>
                  )}

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setWalletUser(u)}
                  >
                    <Wallet className="h-4 w-4" /> Credit/Debit
                  </Button>

                  <Button
                    size="sm"
                    variant={u.is_suspended ? "secondary" : "destructive"}
                    onClick={() =>
                      updateUser(u.id, u.role, !u.is_suspended, u.agent_tier_id)
                    }
                  >
                    {u.is_suspended ? "Unsuspend" : "Suspend"}
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="agents">
        <Card>
          <CardHeader>
            <CardTitle>Agent Upgrade Applications</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {agentApplications.length === 0 ? (
              <p className="text-sm text-muted-foreground">No applications yet.</p>
            ) : (
              agentApplications.map((app) => (
                <div
                  key={app.id}
                  className="rounded-xl border border-border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="font-semibold flex items-center gap-2">
                      <span>{app.business_name}</span>
                      <Badge className="capitalize">{app.status}</Badge>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {app.userName} ({app.userEmail}) • {app.business_address} •
                      Vol: {app.expected_monthly_volume}
                    </div>
                    <p className="text-xs">{app.reason}</p>
                  </div>
                  {app.status === "pending" && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => reviewAgent(app.id, "approved")}
                      >
                        Approve Agent
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => reviewAgent(app.id, "rejected")}
                      >
                        Reject
                      </Button>
                    </div>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="api">
        <Card>
          <CardHeader>
            <CardTitle>Developer / Reseller API Clients</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {apiClients.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No API client requests yet.
              </p>
            ) : (
              apiClients.map((client) => (
                <div
                  key={client.id}
                  className="rounded-xl border border-border p-4 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold flex items-center gap-2">
                        <span>{client.business_name}</span>
                        <Badge className="capitalize">{client.status}</Badge>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {client.userEmail} • {client.website_url || "No URL"}
                      </div>
                      <p className="text-xs mt-1">{client.use_case}</p>
                    </div>
                    <div className="flex flex-wrap gap-2 items-center">
                      <Select
                        className="w-32"
                        value={client.price_tier}
                        onChange={(e) =>
                          updateApiClient(client, {
                            price_tier: e.target.value as
                              | "customer"
                              | "agent"
                              | "custom",
                          })
                        }
                      >
                        <option value="customer">Customer Tier</option>
                        <option value="agent">Agent Tier</option>
                        <option value="custom">Custom Discount</option>
                      </Select>
                      <Input
                        type="number"
                        className="w-24"
                        title="Rate limit per minute"
                        defaultValue={client.rate_limit_per_minute}
                        onBlur={(e) =>
                          updateApiClient(client, {
                            rate_limit_per_minute: Number(e.target.value) || 60,
                          })
                        }
                      />
                      {client.status !== "approved" && (
                        <Button
                          size="sm"
                          onClick={() =>
                            updateApiClient(client, { status: "approved" })
                          }
                        >
                          Approve
                        </Button>
                      )}
                      {client.status === "approved" && (
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() =>
                            updateApiClient(client, { status: "suspended" })
                          }
                        >
                          Suspend
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </TabsContent>

      <Dialog
        open={Boolean(walletUser)}
        onOpenChange={(open) => !open && setWalletUser(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Manual Wallet Adjustment — {walletUser?.email}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleWalletAdjustment} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Action</Label>
              <Select
                value={txType}
                onChange={(e) =>
                  setTxType(e.target.value as "credit" | "debit")
                }
              >
                <option value="credit">Credit Wallet (+)</option>
                <option value="debit">Debit Wallet (-)</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Amount (₦)</Label>
              <Input
                type="number"
                min={1}
                step="0.01"
                value={amountNaira}
                onChange={(e) => setAmountNaira(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Mandatory Audit Reason</Label>
              <Input
                placeholder="e.g. Refund for duplicate charge or manual top-up"
                value={adjReason}
                onChange={(e) => setAdjReason(e.target.value)}
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={busy}>
              Confirm Wallet Adjustment
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </Tabs>
  );
}
