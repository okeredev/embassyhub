"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BookmarkPlus, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface Beneficiary {
  id: string;
  type: "phone" | "meter" | "smartcard";
  label: string;
  identifier: string;
  provider_code: string;
  customer_name: string | null;
}

export function BeneficiariesManager({
  initialItems,
}: {
  initialItems: Beneficiary[];
}) {
  const router = useRouter();
  const [type, setType] = React.useState<"phone" | "meter" | "smartcard">("phone");
  const [label, setLabel] = React.useState("");
  const [identifier, setIdentifier] = React.useState("");
  const [providerCode, setProviderCode] = React.useState("mtn");
  const [saving, setSaving] = React.useState(false);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/beneficiaries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, label, identifier, providerCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not save beneficiary");
        return;
      }
      toast.success("Beneficiary saved!");
      setLabel("");
      setIdentifier("");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/beneficiaries?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast.success("Removed");
      router.refresh();
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <Card>
        <CardHeader>
          <CardTitle>Add Beneficiary</CardTitle>
          <CardDescription>
            Save frequently used phone numbers, prepaid meters, or smartcards.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="b-type">Type</Label>
              <Select
                id="b-type"
                value={type}
                onChange={(e) => {
                  const next = e.target.value as "phone" | "meter" | "smartcard";
                  setType(next);
                  setProviderCode(
                    next === "phone"
                      ? "mtn"
                      : next === "meter"
                        ? "ikeja-electric"
                        : "dstv"
                  );
                }}
              >
                <option value="phone">Phone Number (Airtime/Data)</option>
                <option value="meter">Electricity Meter</option>
                <option value="smartcard">Cable TV Smartcard / IUC</option>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="b-label">Nickname / Label</Label>
              <Input
                id="b-label"
                placeholder="e.g. Home Prepaid Meter"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="b-provider">Provider / Network / DisCo</Label>
              <Input
                id="b-provider"
                placeholder="mtn / ikeja-electric / dstv"
                value={providerCode}
                onChange={(e) => setProviderCode(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="b-id">Number / Meter / Smartcard</Label>
              <Input
                id="b-id"
                placeholder="08012345678"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
              />
            </div>

            <Button type="submit" className="w-full" disabled={saving}>
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <BookmarkPlus className="h-4 w-4" />
              )}
              Save Beneficiary
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Saved Beneficiaries</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {initialItems.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              No saved beneficiaries yet.
            </p>
          ) : (
            initialItems.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between rounded-xl border border-border p-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{b.label}</span>
                    <Badge variant="outline" className="uppercase text-[11px]">
                      {b.type}
                    </Badge>
                  </div>
                  <div className="text-sm text-muted-foreground font-mono">
                    {b.provider_code.toUpperCase()} • {b.identifier}
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Delete beneficiary"
                  onClick={() => handleDelete(b.id)}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
