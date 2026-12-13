"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Save, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type {
  AnnouncementBannerSetting,
  BankAccountSetting,
  BrandSetting,
  PaystackConfigSetting,
  VtuPolicySetting,
} from "@/types";

export function SettingsManager({
  initialBrand,
  initialBanner,
  initialBanks,
  initialPaystack,
  initialVtu,
  initialTemplates,
  envStatus,
}: {
  initialBrand: BrandSetting;
  initialBanner: AnnouncementBannerSetting;
  initialBanks: BankAccountSetting[];
  initialPaystack: PaystackConfigSetting;
  initialVtu: VtuPolicySetting;
  initialTemplates: Record<string, string>;
  envStatus: Record<string, boolean>;
}) {
  const router = useRouter();
  const [brand, setBrand] = React.useState(initialBrand);
  const [banner, setBanner] = React.useState(initialBanner);
  const [banks, setBanks] = React.useState(initialBanks);
  const [paystack, setPaystack] = React.useState(initialPaystack);
  const [vtu, setVtu] = React.useState(initialVtu);
  const [templates, setTemplates] = React.useState(initialTemplates);
  const [savingKey, setSavingKey] = React.useState<string | null>(null);

  async function saveSetting(key: string, value: unknown) {
    setSavingKey(key);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, value }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to save");
        return;
      }
      toast.success(`Saved ${key}`);
      router.refresh();
    } finally {
      setSavingKey(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Integration Keys Status */}
      <Card>
        <CardHeader>
          <CardTitle>Provider Keys &amp; Environment Status</CardTitle>
          <CardDescription>
            Secrets live strictly in environment variables (`.env.local` / Vercel).
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          {Object.entries(envStatus).map(([name, configured]) => (
            <div
              key={name}
              className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm"
            >
              <span className="font-medium">{name}</span>
              <Badge variant={configured ? "success" : "accent"}>
                {configured ? "Configured" : "Not Set (Sandbox/Fallback)"}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Brand & Contact */}
      <Card>
        <CardHeader>
          <CardTitle>Brand &amp; Support Contact</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Brand Name</Label>
              <Input
                value={brand.name}
                onChange={(e) => setBrand({ ...brand, name: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label>Support Email</Label>
              <Input
                value={brand.support_email}
                onChange={(e) =>
                  setBrand({ ...brand, support_email: e.target.value })
                }
              />
            </div>
            <div className="space-y-1">
              <Label>Support Phone</Label>
              <Input
                value={brand.support_phone}
                onChange={(e) =>
                  setBrand({ ...brand, support_phone: e.target.value })
                }
              />
            </div>
            <div className="space-y-1">
              <Label>WhatsApp Number (digits, e.g. 2348012345678)</Label>
              <Input
                value={brand.whatsapp_number}
                onChange={(e) =>
                  setBrand({ ...brand, whatsapp_number: e.target.value })
                }
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label>Office Address</Label>
            <Input
              value={brand.address}
              onChange={(e) => setBrand({ ...brand, address: e.target.value })}
            />
          </div>
          <Button
            onClick={() => saveSetting("brand", brand)}
            disabled={savingKey === "brand"}
          >
            <Save className="h-4 w-4" /> Save Brand &amp; Contact
          </Button>
        </CardContent>
      </Card>

      {/* Announcement Banner */}
      <Card>
        <CardHeader>
          <CardTitle>Sitewide Announcement Banner</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <label className="flex items-center gap-2 text-sm font-medium">
            <Switch
              checked={banner.enabled}
              onCheckedChange={(v) => setBanner({ ...banner, enabled: v })}
            />
            Show announcement banner across public pages
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 space-y-1">
              <Label>Banner Message</Label>
              <Input
                value={banner.text}
                onChange={(e) => setBanner({ ...banner, text: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label>Variant</Label>
              <Select
                value={banner.variant}
                onChange={(e) =>
                  setBanner({
                    ...banner,
                    variant: e.target.value as "info" | "warning" | "success",
                  })
                }
              >
                <option value="info">Green (Info)</option>
                <option value="success">Emerald (Success)</option>
                <option value="warning">Amber (Alert)</option>
              </Select>
            </div>
          </div>
          <Button
            onClick={() => saveSetting("announcement_banner", banner)}
            disabled={savingKey === "announcement_banner"}
          >
            <Save className="h-4 w-4" /> Save Banner
          </Button>
        </CardContent>
      </Card>

      {/* Bank Accounts */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Bank Accounts (Manual Transfers)</CardTitle>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              setBanks([
                ...banks,
                {
                  id: `bank-${Date.now()}`,
                  bank_name: "New Bank",
                  account_name: brand.name,
                  account_number: "0000000000",
                  is_active: true,
                },
              ])
            }
          >
            <Plus className="h-4 w-4" /> Add Bank
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {banks.map((b, idx) => (
            <div
              key={b.id}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center border border-border rounded-xl p-3"
            >
              <Input
                className="sm:col-span-3"
                value={b.bank_name}
                onChange={(e) => {
                  const next = [...banks];
                  next[idx] = { ...b, bank_name: e.target.value };
                  setBanks(next);
                }}
                placeholder="Bank Name"
              />
              <Input
                className="sm:col-span-4"
                value={b.account_name}
                onChange={(e) => {
                  const next = [...banks];
                  next[idx] = { ...b, account_name: e.target.value };
                  setBanks(next);
                }}
                placeholder="Account Name"
              />
              <Input
                className="sm:col-span-3"
                value={b.account_number}
                onChange={(e) => {
                  const next = [...banks];
                  next[idx] = { ...b, account_number: e.target.value };
                  setBanks(next);
                }}
                placeholder="Account Number"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="sm:col-span-2"
                onClick={() => setBanks(banks.filter((_, i) => i !== idx))}
              >
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          ))}
          <Button
            onClick={() => saveSetting("bank_accounts", banks)}
            disabled={savingKey === "bank_accounts"}
          >
            <Save className="h-4 w-4" /> Save Bank Accounts
          </Button>
        </CardContent>
      </Card>

      {/* VTU & Paystack Policy */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Paystack Fee Pass-Through</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <label className="flex items-center gap-2 text-sm font-medium">
              <Switch
                checked={paystack.fee_pass_through}
                onCheckedChange={(v) =>
                  setPaystack({ ...paystack, fee_pass_through: v })
                }
              />
              Pass Paystack gateway fee to customer
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Fee %</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={paystack.fee_percent}
                  onChange={(e) =>
                    setPaystack({
                      ...paystack,
                      fee_percent: Number(e.target.value),
                    })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label>Fee Cap (₦)</Label>
                <Input
                  type="number"
                  value={paystack.fee_cap_kobo / 100}
                  onChange={(e) =>
                    setPaystack({
                      ...paystack,
                      fee_cap_kobo: Math.round(Number(e.target.value) * 100),
                    })
                  }
                />
              </div>
            </div>
            <Button
              onClick={() => saveSetting("paystack_config", paystack)}
              disabled={savingKey === "paystack_config"}
            >
              <Save className="h-4 w-4" /> Save Paystack Policy
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>VTU Fulfilment Policy</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <Label>Active VTU Provider</Label>
              <Select
                value={vtu.active_provider}
                onChange={(e) =>
                  setVtu({
                    ...vtu,
                    active_provider: e.target.value as
                      | "sandbox"
                      | "vtpass"
                      | "clubkonnect",
                  })
                }
              >
                <option value="sandbox">Sandbox (Fake Test Provider)</option>
                <option value="vtpass">VTpass</option>
                <option value="clubkonnect">ClubKonnect</option>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>When Automatic VTU Fails</Label>
              <Select
                value={vtu.on_failure}
                onChange={(e) =>
                  setVtu({
                    ...vtu,
                    on_failure: e.target.value as "refund" | "route_to_manual",
                  })
                }
              >
                <option value="refund">Refund Wallet Immediately</option>
                <option value="route_to_manual">
                  Route to Manual Staff Queue (when supported)
                </option>
              </Select>
            </div>
            <label className="flex items-center gap-2 text-sm font-medium">
              <Switch
                checked={vtu.sandbox_mode}
                onCheckedChange={(c) => setVtu({ ...vtu, sandbox_mode: c })}
              />
              Force VTU Sandbox Mode
            </label>
            <Button
              onClick={() => saveSetting("vtu_policy", vtu)}
              disabled={savingKey === "vtu_policy"}
            >
              <Save className="h-4 w-4" /> Save VTU Policy
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Notification Templates */}
      <Card>
        <CardHeader>
          <CardTitle>Notification Templates</CardTitle>
          <CardDescription>
            Variables: {"{{order_number}}"}, {"{{service_name}}"}, {"{{amount}}"},{" "}
            {"{{reason}}"}, {"{{delivery_summary}}"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {Object.entries(templates).map(([k, val]) => (
            <div key={k} className="space-y-1">
              <Label className="capitalize">{k.replace(/_/g, " ")}</Label>
              <Textarea
                rows={2}
                value={val}
                onChange={(e) =>
                  setTemplates({ ...templates, [k]: e.target.value })
                }
              />
            </div>
          ))}
          <Button
            onClick={() => saveSetting("notification_templates", templates)}
            disabled={savingKey === "notification_templates"}
          >
            <Save className="h-4 w-4" /> Save Templates
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
