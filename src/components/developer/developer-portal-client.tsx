"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Copy,
  KeyRound,
  Plus,
  RefreshCw,
  RotateCw,
  Trash2,
  Webhook,
} from "lucide-react";
import { formatNaira } from "@/lib/utils/currency";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface ApiClientData {
  id: string;
  business_name: string;
  website_url: string | null;
  use_case: string;
  status: "pending" | "approved" | "suspended" | "rejected";
  price_tier: string;
  rate_limit_per_minute: number;
  rejection_reason: string | null;
}

interface ApiKeyRow {
  id: string;
  name: string;
  environment: "live" | "test";
  key_prefix: string;
  scopes: string[];
  ip_whitelist: string[];
  is_active: boolean;
  last_used_at: string | null;
  created_at: string;
}

interface WebhookRow {
  id: string;
  url: string;
  events: string[];
  is_active: boolean;
  created_at: string;
}

interface DeliveryRow {
  id: string;
  event_type: string;
  status: string;
  attempt_count: number;
  response_status: number | null;
  response_body: string | null;
  created_at: string;
}

interface RequestLogRow {
  id: string;
  method: string;
  path: string;
  status_code: number;
  latency_ms: number;
  environment: string | null;
  error_code: string | null;
  created_at: string;
}

interface ApiOrderRow {
  id: string;
  order_number: string;
  client_reference: string | null;
  status: string;
  is_sandbox: boolean;
  total_amount_kobo: number;
  created_at: string;
  serviceName: string;
}

const ALL_SCOPES = [
  "services:read",
  "orders:write",
  "wallet:read",
  "webhooks:manage",
] as const;

export function DeveloperPortalClient({
  client,
  keys,
  webhooks,
  deliveries,
  requestLogs,
  apiOrders,
}: {
  client: ApiClientData | null;
  keys: ApiKeyRow[];
  webhooks: WebhookRow[];
  deliveries: DeliveryRow[];
  requestLogs: RequestLogRow[];
  apiOrders: ApiOrderRow[];
}) {
  const router = useRouter();
  const [bizName, setBizName] = React.useState("");
  const [website, setWebsite] = React.useState("");
  const [useCase, setUseCase] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const [keyName, setKeyName] = React.useState("");
  const [keyEnv, setKeyEnv] = React.useState<"test" | "live">("test");
  const [selectedScopes, setSelectedScopes] = React.useState<string[]>([
    ...ALL_SCOPES,
  ]);
  const [ipText, setIpText] = React.useState("");
  const [revealedSecret, setRevealedSecret] = React.useState<{
    label: string;
    value: string;
  } | null>(null);

  const [webhookUrl, setWebhookUrl] = React.useState("");

  async function applyForApi(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/developer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "apply",
          businessName: bizName,
          websiteUrl: website,
          useCase,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Application failed");
        return;
      }
      toast.success("Developer API access requested!");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function createKey(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const ips = ipText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await fetch("/api/developer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_key",
          name: keyName,
          environment: keyEnv,
          scopes: selectedScopes,
          ipWhitelist: ips,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to create key");
        return;
      }
      setRevealedSecret({
        label: `New ${keyEnv.toUpperCase()} API Key (shown once!)`,
        value: data.rawKey,
      });
      setKeyName("");
      setIpText("");
      toast.success("API key generated");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function rotateKey(keyId: string) {
    const res = await fetch("/api/developer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "rotate_key", keyId }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Rotation failed");
      return;
    }
    setRevealedSecret({
      label: "Rotated API Key (save now — shown once!)",
      value: data.rawKey,
    });
    toast.success("API key rotated");
    router.refresh();
  }

  async function revokeKey(keyId: string) {
    const res = await fetch("/api/developer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "revoke_key", keyId }),
    });
    if (res.ok) {
      toast.success("Key revoked");
      router.refresh();
    }
  }

  async function addWebhook(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/developer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create_webhook", url: webhookUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not create webhook");
        return;
      }
      setRevealedSecret({
        label: "Webhook Signing Secret (save now for HMAC-SHA256 verification)",
        value: data.signingSecret,
      });
      setWebhookUrl("");
      toast.success("Webhook endpoint registered");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function deleteWebhook(webhookId: string) {
    const res = await fetch("/api/developer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete_webhook", webhookId }),
    });
    if (res.ok) {
      toast.success("Webhook deleted");
      router.refresh();
    }
  }

  async function replayDelivery(deliveryId: string) {
    const res = await fetch("/api/developer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "replay_delivery", deliveryId }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Replay failed");
      return;
    }
    toast.success(`Replay status: ${data.delivery?.status || "sent"}`);
    router.refresh();
  }

  if (!client) {
    return (
      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>Request Reseller API Access</CardTitle>
          <CardDescription>
            Connect your own website, mobile app, or bot to resell exam PINs,
            VTU, and cyber café services from your wallet.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={applyForApi} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Business / App Name</Label>
              <Input
                value={bizName}
                onChange={(e) => setBizName(e.target.value)}
                placeholder="e.g. NaijaPay Tech Ltd"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Website / App URL (Optional)</Label>
              <Input
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://myapp.ng"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Integration Use Case</Label>
              <Textarea
                value={useCase}
                onChange={(e) => setUseCase(e.target.value)}
                placeholder="Describe which services you want to sell via API..."
                required
              />
            </div>
            <Button type="submit" disabled={busy}>
              Apply for API Access
            </Button>
          </form>
        </CardContent>
      </Card>
    );
  }

  if (client.status !== "approved") {
    return (
      <Alert variant={client.status === "pending" ? "info" : "destructive"}>
        <div className="space-y-1">
          <div className="font-semibold capitalize">
            API Access Status: {client.status}
          </div>
          <p className="text-xs">
            Business: {client.business_name}.{" "}
            {client.status === "pending"
              ? "An administrator will review your application shortly."
              : client.rejection_reason || "Contact support for assistance."}
          </p>
        </div>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-3 items-center text-xs">
        <Badge variant="success">Approved API Partner</Badge>
        <Badge variant="outline">Price Tier: {client.price_tier}</Badge>
        <Badge variant="outline">
          Rate Limit: {client.rate_limit_per_minute} req/min
        </Badge>
      </div>

      {revealedSecret && (
        <Alert variant="warning">
          <div className="w-full space-y-2">
            <div className="font-semibold">{revealedSecret.label}</div>
            <div className="flex items-center justify-between gap-2 rounded-lg bg-card p-2.5 font-mono text-xs border border-border">
              <span className="break-all">{revealedSecret.value}</span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  navigator.clipboard?.writeText(revealedSecret.value);
                  toast.success("Copied to clipboard");
                }}
              >
                <Copy className="h-3.5 w-3.5" /> Copy
              </Button>
            </div>
          </div>
        </Alert>
      )}

      <Tabs defaultValue="keys" className="space-y-4">
        <TabsList>
          <TabsTrigger value="keys">API Keys ({keys.length})</TabsTrigger>
          <TabsTrigger value="webhooks">
            Webhooks ({webhooks.length})
          </TabsTrigger>
          <TabsTrigger value="logs">
            Deliveries &amp; Usage ({requestLogs.length})
          </TabsTrigger>
          <TabsTrigger value="orders">
            API Orders ({apiOrders.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="keys" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Generate API Key</CardTitle>
              <CardDescription>
                Use <code>sk_test_...</code> for sandbox testing (zero wallet
                charge) and <code>sk_live_...</code> for production.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={createKey} className="space-y-4 max-w-xl">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label>Key Name</Label>
                    <Input
                      value={keyName}
                      onChange={(e) => setKeyName(e.target.value)}
                      placeholder="Production Backend"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Environment</Label>
                    <Select
                      value={keyEnv}
                      onChange={(e) =>
                        setKeyEnv(e.target.value as "live" | "test")
                      }
                    >
                      <option value="test">Test / Sandbox (sk_test_)</option>
                      <option value="live">Live Production (sk_live_)</option>
                    </Select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Permission Scopes</Label>
                  <div className="flex flex-wrap gap-2">
                    {ALL_SCOPES.map((sc) => {
                      const active = selectedScopes.includes(sc);
                      return (
                        <Button
                          key={sc}
                          type="button"
                          size="sm"
                          variant={active ? "secondary" : "outline"}
                          onClick={() =>
                            setSelectedScopes((prev) =>
                              active
                                ? prev.filter((s) => s !== sc)
                                : [...prev, sc]
                            )
                          }
                        >
                          {sc}
                        </Button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1">
                  <Label>IP Whitelist (Optional, comma-separated)</Label>
                  <Input
                    value={ipText}
                    onChange={(e) => setIpText(e.target.value)}
                    placeholder="e.g. 102.89.10.2, 54.12.33.1"
                  />
                </div>

                <Button type="submit" disabled={busy || selectedScopes.length === 0}>
                  <KeyRound className="h-4 w-4" /> Generate Key
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Your API Keys</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {keys.map((k) => (
                <div
                  key={k.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border p-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold">{k.name}</span>
                      <Badge variant={k.environment === "live" ? "default" : "accent"}>
                        {k.environment.toUpperCase()}
                      </Badge>
                      <Badge variant={k.is_active ? "success" : "destructive"}>
                        {k.is_active ? "Active" : "Revoked"}
                      </Badge>
                    </div>
                    <div className="text-xs font-mono text-muted-foreground">
                      Prefix: {k.key_prefix}... • Scopes: {k.scopes.join(", ")}
                      {k.ip_whitelist.length > 0
                        ? ` • IPs: ${k.ip_whitelist.join(", ")}`
                        : ""}
                    </div>
                  </div>
                  {k.is_active && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => rotateKey(k.id)}
                      >
                        <RotateCw className="h-3.5 w-3.5" /> Rotate
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => revokeKey(k.id)}
                      >
                        Revoke
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="webhooks" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Register Webhook Endpoint</CardTitle>
              <CardDescription>
                Receive HMAC-SHA256 signed events (`X-Signature` + `X-Timestamp`)
                with 5 automatic retries over 24 hours.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={addWebhook} className="flex flex-col sm:flex-row gap-3 max-w-xl">
                <Input
                  type="url"
                  placeholder="https://yourapp.com/webhooks/embassyhub"
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  required
                />
                <Button type="submit" disabled={busy}>
                  <Plus className="h-4 w-4" /> Add Endpoint
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Configured Endpoints</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {webhooks.length === 0 ? (
                <p className="text-sm text-muted-foreground">No endpoints yet.</p>
              ) : (
                webhooks.map((wh) => (
                  <div
                    key={wh.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border p-4"
                  >
                    <div>
                      <div className="font-mono text-sm font-semibold flex items-center gap-2">
                        <Webhook className="h-4 w-4 text-primary" />
                        {wh.url}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        Events: {wh.events.join(", ")}
                      </div>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => deleteWebhook(wh.id)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="logs" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Webhook Delivery Logs</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {deliveries.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No webhook deliveries recorded yet.
                </p>
              ) : (
                deliveries.map((d) => (
                  <div
                    key={d.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-border p-3 text-xs"
                  >
                    <div>
                      <span className="font-mono font-semibold">{d.event_type}</span>{" "}
                      • Status:{" "}
                      <Badge
                        variant={
                          d.status === "delivered"
                            ? "success"
                            : d.status === "failed"
                              ? "destructive"
                              : "accent"
                        }
                      >
                        {d.status}
                      </Badge>{" "}
                      • HTTP {d.response_status ?? "—"} (Attempts: {d.attempt_count})
                      <div className="text-muted-foreground mt-0.5">
                        {new Date(d.created_at).toLocaleString("en-NG")}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => replayDelivery(d.id)}
                    >
                      <RefreshCw className="h-3.5 w-3.5" /> Replay
                    </Button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent API Requests</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {requestLogs.map((l) => (
                <div
                  key={l.id}
                  className="flex items-center justify-between border-b border-border py-2 text-xs last:border-0"
                >
                  <div className="font-mono">
                    <span className="font-bold">{l.method}</span> {l.path}{" "}
                    <Badge variant="outline" className="ml-1">
                      {l.environment || "—"}
                    </Badge>
                  </div>
                  <div className="font-mono text-muted-foreground">
                    {l.status_code} • {l.latency_ms}ms{" "}
                    {l.error_code ? `(${l.error_code})` : ""}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="orders">
          <Card>
            <CardHeader>
              <CardTitle>API Orders</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {apiOrders.map((o) => (
                <div
                  key={o.id}
                  className="flex items-center justify-between border-b border-border py-2.5 text-sm last:border-0"
                >
                  <div>
                    <div className="font-medium flex items-center gap-2">
                      <span>{o.serviceName}</span>
                      {o.is_sandbox && <Badge variant="outline">Sandbox</Badge>}
                    </div>
                    <div className="text-xs text-muted-foreground font-mono">
                      {o.order_number} • Ref: {o.client_reference || "—"}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold">{formatNaira(o.total_amount_kobo)}</div>
                    <Badge variant="secondary" className="capitalize">
                      {o.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
