"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Edit3, Loader2, Plus, Trash2 } from "lucide-react";
import { formatNaira } from "@/lib/utils/currency";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { RequiredDocumentSpec, ServiceFieldSchema, ServiceFieldType, ServiceRecord } from "@/types";

interface CategoryOption {
  id: string;
  name: string;
}

export function ServicesManager({
  categories,
  services,
}: {
  categories: CategoryOption[];
  services: ServiceRecord[];
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const [editingId, setEditingId] = React.useState<string | undefined>();
  const [categoryId, setCategoryId] = React.useState(categories[0]?.id || "");
  const [name, setName] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [shortDesc, setShortDesc] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [customerPriceNgn, setCustomerPriceNgn] = React.useState("1000");
  const [agentPriceNgn, setAgentPriceNgn] = React.useState("800");
  const [costPriceNgn, setCostPriceNgn] = React.useState("500");
  const [isAvailable, setIsAvailable] = React.useState(true);
  const [isFeatured, setIsFeatured] = React.useState(false);
  const [fulfilmentType, setFulfilmentType] = React.useState<"automatic" | "manual">("manual");
  const [allowFallback, setAllowFallback] = React.useState(false);
  const [vtuCode, setVtuCode] = React.useState("");
  const [vtuType, setVtuType] = React.useState("");
  const [imageUrl, setImageUrl] = React.useState("");
  const [estimatedTime, setEstimatedTime] = React.useState("15 - 30 mins");
  const [fields, setFields] = React.useState<ServiceFieldSchema[]>([]);
  const [docs, setDocs] = React.useState<RequiredDocumentSpec[]>([]);

  function openNew() {
    setEditingId(undefined);
    setCategoryId(categories[0]?.id || "");
    setName("");
    setSlug("");
    setShortDesc("");
    setDescription("");
    setCustomerPriceNgn("1000");
    setAgentPriceNgn("850");
    setCostPriceNgn("600");
    setIsAvailable(true);
    setIsFeatured(false);
    setFulfilmentType("manual");
    setAllowFallback(false);
    setVtuCode("");
    setVtuType("");
    setImageUrl("");
    setEstimatedTime("15 - 30 mins");
    setFields([]);
    setDocs([]);
    setOpen(true);
  }

  function openEdit(svc: ServiceRecord) {
    setEditingId(svc.id);
    setCategoryId(svc.category_id);
    setName(svc.name);
    setSlug(svc.slug);
    setShortDesc(svc.short_description);
    setDescription(svc.description);
    setCustomerPriceNgn(String(svc.customer_price_kobo / 100));
    setAgentPriceNgn(String(svc.agent_price_kobo / 100));
    setCostPriceNgn(String(svc.cost_price_kobo / 100));
    setIsAvailable(svc.is_available);
    setIsFeatured(svc.is_featured);
    setFulfilmentType(svc.fulfilment_type);
    setAllowFallback(svc.allow_manual_fallback);
    setVtuCode(svc.vtu_provider_code || "");
    setVtuType(svc.vtu_service_type || "");
    setImageUrl(svc.image_url || "");
    setEstimatedTime(svc.estimated_time);
    setFields(svc.form_schema || []);
    setDocs(svc.required_documents || []);
    setOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingId,
          category_id: categoryId,
          name,
          slug,
          short_description: shortDesc,
          description,
          customer_price_kobo: Math.round(Number(customerPriceNgn) * 100),
          agent_price_kobo: Math.round(Number(agentPriceNgn) * 100),
          cost_price_kobo: Math.round(Number(costPriceNgn) * 100),
          is_available: isAvailable,
          is_featured: isFeatured,
          fulfilment_type: fulfilmentType,
          allow_manual_fallback: allowFallback,
          vtu_provider_code: vtuCode || null,
          vtu_service_type: vtuType || null,
          image_url: imageUrl || null,
          estimated_time: estimatedTime,
          form_schema: fields,
          required_documents: docs,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not save service");
        return;
      }
      toast.success(editingId ? "Service updated" : "Service created");
      setOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this service? (Only works if no orders exist yet.)")) {
      return;
    }
    const res = await fetch(`/api/admin/services?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Could not delete service");
      return;
    }
    toast.success("Service deleted");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={openNew}>
          <Plus className="h-4 w-4" /> Add New Service
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Services ({services.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {services.map((svc) => (
            <div
              key={svc.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border p-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold">{svc.name}</span>
                  <Badge variant={svc.is_available ? "success" : "destructive"}>
                    {svc.is_available ? "Available" : "Disabled"}
                  </Badge>
                  <Badge variant="outline" className="capitalize">
                    {svc.fulfilment_type}
                  </Badge>
                </div>
                <div className="text-xs text-muted-foreground">
                  Customer: <strong>{formatNaira(svc.customer_price_kobo)}</strong> •
                  Agent: <strong>{formatNaira(svc.agent_price_kobo)}</strong> •
                  Cost: <strong>{formatNaira(svc.cost_price_kobo)}</strong> • Slug:{" "}
                  <code>{svc.slug}</code>
                </div>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => openEdit(svc)}>
                  <Edit3 className="h-4 w-4" /> Edit
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleDelete(svc.id)}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Service" : "Create Service"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Category</Label>
                <Select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Slug</Label>
                <Input
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="waec-result-checker-pin"
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label>Service Name</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1">
              <Label>Short Summary</Label>
              <Input
                value={shortDesc}
                onChange={(e) => setShortDesc(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1">
              <Label>Full Description</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label>Customer (₦)</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={customerPriceNgn}
                  onChange={(e) => setCustomerPriceNgn(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Agent (₦)</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={agentPriceNgn}
                  onChange={(e) => setAgentPriceNgn(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Cost (₦)</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={costPriceNgn}
                  onChange={(e) => setCostPriceNgn(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Fulfilment Type</Label>
                <Select
                  value={fulfilmentType}
                  onChange={(e) =>
                    setFulfilmentType(e.target.value as "automatic" | "manual")
                  }
                >
                  <option value="manual">Manual (Staff Queue)</option>
                  <option value="automatic">Automatic (VTU)</option>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Estimated Time</Label>
                <Input
                  value={estimatedTime}
                  onChange={(e) => setEstimatedTime(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label>Image Path / URL (Optional)</Label>
              <Input
                placeholder="/images/cards/waec-result-checker-pin.svg"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
              />
            </div>

            {fulfilmentType === "automatic" && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>VTU Service Type</Label>
                  <Input
                    placeholder="exam_pin | jamb_pin | airtime | data | electricity | cable"
                    value={vtuType}
                    onChange={(e) => setVtuType(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>VTU Provider Code</Label>
                  <Input
                    placeholder="waec | jamb-utme-no-mock | airtime"
                    value={vtuCode}
                    onChange={(e) => setVtuCode(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-6 py-2">
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={isAvailable} onCheckedChange={setIsAvailable} />
                Available for Purchase
              </label>
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={isFeatured} onCheckedChange={setIsFeatured} />
                Featured on Home
              </label>
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={allowFallback} onCheckedChange={setAllowFallback} />
                Manual Fallback
              </label>
            </div>

            {/* Dynamic Form Schema Builder */}
            <div className="border-t border-border pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <Label>Dynamic Form Fields ({fields.length})</Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setFields((prev) => [
                      ...prev,
                      {
                        name: `field_${prev.length + 1}`,
                        label: "New Field",
                        type: "text",
                        required: true,
                      },
                    ])
                  }
                >
                  <Plus className="h-3.5 w-3.5" /> Add Field
                </Button>
              </div>
              {fields.map((f, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-12 gap-2 items-center rounded-lg border border-border p-2.5"
                >
                  <Input
                    className="col-span-3"
                    placeholder="key"
                    value={f.name}
                    onChange={(e) => {
                      const next = [...fields];
                      next[idx] = { ...f, name: e.target.value };
                      setFields(next);
                    }}
                  />
                  <Input
                    className="col-span-4"
                    placeholder="Label"
                    value={f.label}
                    onChange={(e) => {
                      const next = [...fields];
                      next[idx] = { ...f, label: e.target.value };
                      setFields(next);
                    }}
                  />
                  <Select
                    className="col-span-3"
                    value={f.type}
                    onChange={(e) => {
                      const next = [...fields];
                      next[idx] = {
                        ...f,
                        type: e.target.value as ServiceFieldType,
                      };
                      setFields(next);
                    }}
                  >
                    <option value="text">Text</option>
                    <option value="textarea">Textarea</option>
                    <option value="number">Number</option>
                    <option value="tel">Phone</option>
                    <option value="email">Email</option>
                    <option value="date">Date</option>
                    <option value="select">Select</option>
                  </Select>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="col-span-2"
                    onClick={() =>
                      setFields((prev) => prev.filter((_, i) => i !== idx))
                    }
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>

            {/* Required Documents Builder */}
            <div className="border-t border-border pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <Label>Required Document Uploads ({docs.length})</Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setDocs((prev) => [
                      ...prev,
                      {
                        key: `doc_${prev.length + 1}`,
                        label: "Supporting Document",
                        required: true,
                      },
                    ])
                  }
                >
                  <Plus className="h-3.5 w-3.5" /> Add Document
                </Button>
              </div>
              {docs.map((d, idx) => (
                <div key={idx} className="flex gap-2 items-center">
                  <Input
                    placeholder="key"
                    value={d.key}
                    onChange={(e) => {
                      const next = [...docs];
                      next[idx] = { ...d, key: e.target.value };
                      setDocs(next);
                    }}
                  />
                  <Input
                    placeholder="Document Label"
                    value={d.label}
                    onChange={(e) => {
                      const next = [...docs];
                      next[idx] = { ...d, label: e.target.value };
                      setDocs(next);
                    }}
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() =>
                      setDocs((prev) => prev.filter((_, i) => i !== idx))
                    }
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>

            <Button type="submit" className="w-full" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Service
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
