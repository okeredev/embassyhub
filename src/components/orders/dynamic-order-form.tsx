"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, Loader2, ShieldCheck, Wallet } from "lucide-react";
import { formatNaira } from "@/lib/utils/currency";
import { resolveServicePriceKobo } from "@/lib/pricing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Alert } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { VtuCableBouquet, VtuDataPlan } from "@/lib/vtu/types";
import type { AgentTierRecord, ServiceRecord, UserRole } from "@/types";

interface BeneficiaryItem {
  id: string;
  type: "phone" | "meter" | "smartcard";
  label: string;
  identifier: string;
  provider_code: string;
  customer_name: string | null;
}

export function DynamicOrderForm({
  service,
  role,
  agentTier,
  walletBalanceKobo,
  beneficiaries = [],
}: {
  service: ServiceRecord;
  role: UserRole;
  agentTier?: AgentTierRecord | null;
  walletBalanceKobo: number;
  beneficiaries?: BeneficiaryItem[];
}) {
  const router = useRouter();
  const [formValues, setFormValues] = React.useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const f of service.form_schema) {
      if (f.type === "select" && f.options?.length) {
        init[f.name] = f.options[0];
      } else {
        init[f.name] = "";
      }
    }
    return init;
  });
  const [quantity, setQuantity] = React.useState(1);
  const [docFiles, setDocFiles] = React.useState<Record<string, File | null>>({});
  const [dataPlans, setDataPlans] = React.useState<VtuDataPlan[]>([]);
  const [cableBouquets, setCableBouquets] = React.useState<VtuCableBouquet[]>([]);
  const [verifiedCustomer, setVerifiedCustomer] = React.useState<string | null>(null);
  const [verifying, setVerifying] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  const hasDataPlanField = service.form_schema.some((f) => f.type === "data_plan");
  const hasCablePlanField = service.form_schema.some((f) => f.type === "cable_plan");

  React.useEffect(() => {
    if (!hasDataPlanField) return;
    const net = formValues.network || "mtn";
    fetch(`/api/vtu/lookup?kind=data-plans&network=${encodeURIComponent(net)}`)
      .then((r) => r.json())
      .then((d) => {
        const plans = (d.plans || []) as VtuDataPlan[];
        setDataPlans(plans);
        if (plans.length > 0) {
          setFormValues((prev) => ({
            ...prev,
            plan_code: plans.some((p) => p.code === prev.plan_code)
              ? prev.plan_code
              : plans[0].code,
          }));
        }
      })
      .catch(() => {});
  }, [hasDataPlanField, formValues.network]);

  React.useEffect(() => {
    if (!hasCablePlanField) return;
    const prov = formValues.provider || "dstv";
    fetch(`/api/vtu/lookup?kind=cable-bouquets&provider=${encodeURIComponent(prov)}`)
      .then((r) => r.json())
      .then((d) => {
        const bouquets = (d.bouquets || []) as VtuCableBouquet[];
        setCableBouquets(bouquets);
        if (bouquets.length > 0) {
          setFormValues((prev) => ({
            ...prev,
            bouquet_code: bouquets.some((b) => b.code === prev.bouquet_code)
              ? prev.bouquet_code
              : bouquets[0].code,
          }));
        }
      })
      .catch(() => {});
  }, [hasCablePlanField, formValues.provider]);

  // Compute live price preview (authoritative price is recomputed server-side!)
  const resolvedBase = resolveServicePriceKobo({ service, role, agentTier });
  let estimatedUnitKobo = resolvedBase.unitPriceKobo;

  if (service.vtu_service_type === "airtime" || service.vtu_service_type === "electricity") {
    const amtNgn = Number(formValues.amount_ngn || 0);
    if (amtNgn > 0 && service.customer_price_kobo > 0) {
      const ratio = resolvedBase.unitPriceKobo / service.customer_price_kobo;
      estimatedUnitKobo = Math.round(amtNgn * 100 * ratio);
    } else {
      estimatedUnitKobo = 0;
    }
  } else if (service.vtu_service_type === "data") {
    const plan = dataPlans.find((p) => p.code === formValues.plan_code);
    if (plan) {
      estimatedUnitKobo = resolveServicePriceKobo({
        service: {
          customer_price_kobo: plan.priceKobo,
          agent_price_kobo: plan.agentPriceKobo,
          cost_price_kobo: plan.costPriceKobo,
        },
        role,
        agentTier,
      }).unitPriceKobo;
    }
  } else if (service.vtu_service_type === "cable") {
    const bq = cableBouquets.find((b) => b.code === formValues.bouquet_code);
    if (bq) {
      estimatedUnitKobo = resolveServicePriceKobo({
        service: {
          customer_price_kobo: bq.priceKobo,
          agent_price_kobo: bq.agentPriceKobo,
          cost_price_kobo: bq.costPriceKobo,
        },
        role,
        agentTier,
      }).unitPriceKobo;
    }
  }

  const totalKobo = estimatedUnitKobo * quantity;
  const insufficient = walletBalanceKobo < totalKobo;

  async function handleVerifyUtility() {
    setVerifying(true);
    setVerifiedCustomer(null);
    try {
      const isMeter = service.vtu_service_type === "electricity";
      const res = await fetch("/api/vtu/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isMeter
            ? {
                kind: "meter",
                disco: formValues.disco,
                meterNumber: formValues.meter_number,
                meterType: formValues.meter_type,
              }
            : {
                kind: "smartcard",
                provider: formValues.provider,
                smartcardNumber: formValues.smartcard_number,
              }
        ),
      });
      const data = await res.json();
      if (res.ok && data.valid) {
        setVerifiedCustomer(data.customerName);
        toast.success(`Verified: ${data.customerName}`);
      } else {
        toast.error("Could not verify number. Check the digits and try again.");
      }
    } catch {
      toast.error("Verification failed");
    } finally {
      setVerifying(false);
    }
  }

  function applyBeneficiary(benId: string) {
    const ben = beneficiaries.find((b) => b.id === benId);
    if (!ben) return;
    if (ben.type === "phone") {
      setFormValues((prev) => ({
        ...prev,
        phone: ben.identifier,
        ...(prev.network !== undefined ? { network: ben.provider_code } : {}),
      }));
    } else if (ben.type === "meter") {
      setFormValues((prev) => ({
        ...prev,
        meter_number: ben.identifier,
        disco: ben.provider_code,
      }));
    } else if (ben.type === "smartcard") {
      setFormValues((prev) => ({
        ...prev,
        smartcard_number: ben.identifier,
        provider: ben.provider_code,
      }));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (insufficient) {
      toast.error("Insufficient wallet balance. Please fund your wallet first.");
      return;
    }

    setSubmitting(true);
    try {
      let res: Response;
      if (service.required_documents.length > 0) {
        const fd = new FormData();
        fd.set("serviceSlug", service.slug);
        fd.set("quantity", String(quantity));
        fd.set("formData", JSON.stringify(formValues));
        for (const doc of service.required_documents) {
          const file = docFiles[doc.key];
          if (file) {
            fd.set(`doc:${doc.key}`, file);
          }
        }
        res = await fetch("/api/orders", { method: "POST", body: fd });
      } else {
        res = await fetch("/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            serviceSlug: service.slug,
            quantity,
            formData: formValues,
          }),
        });
      }

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Order submission failed");
        return;
      }

      toast.success(`Order ${data.order.order_number} submitted!`);
      router.push(`/dashboard/orders/${data.order.id}`);
      router.refresh();
    } catch {
      toast.error("Network error submitting order");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-5">
        <Card>
          <CardHeader>
            <CardTitle>{service.name}</CardTitle>
            <CardDescription>{service.short_description}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {beneficiaries.length > 0 && service.vtu_service_type && (
              <div className="space-y-1.5">
                <Label htmlFor="ben-select">Quick-Fill Saved Beneficiary</Label>
                <Select
                  id="ben-select"
                  defaultValue=""
                  onChange={(e) => applyBeneficiary(e.target.value)}
                >
                  <option value="" disabled>
                    Select a saved phone, meter, or smartcard...
                  </option>
                  {beneficiaries.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.label} ({b.provider_code.toUpperCase()} — {b.identifier})
                    </option>
                  ))}
                </Select>
              </div>
            )}

            {service.vtu_service_type === "exam_pin" && (
              <div className="space-y-1.5">
                <Label htmlFor="qty">Quantity</Label>
                <Input
                  id="qty"
                  type="number"
                  min={1}
                  max={10}
                  value={quantity}
                  onChange={(e) =>
                    setQuantity(Math.max(1, Math.min(10, Number(e.target.value) || 1)))
                  }
                />
              </div>
            )}

            {service.form_schema.map((field) => (
              <div key={field.name} className="space-y-1.5">
                <Label htmlFor={`field-${field.name}`}>
                  {field.label} {field.required && <span className="text-destructive">*</span>}
                </Label>

                {field.type === "textarea" ? (
                  <Textarea
                    id={`field-${field.name}`}
                    required={field.required}
                    placeholder={field.placeholder}
                    value={formValues[field.name] || ""}
                    onChange={(e) =>
                      setFormValues((prev) => ({
                        ...prev,
                        [field.name]: e.target.value,
                      }))
                    }
                  />
                ) : field.type === "select" ? (
                  <Select
                    id={`field-${field.name}`}
                    required={field.required}
                    value={formValues[field.name] || ""}
                    onChange={(e) =>
                      setFormValues((prev) => ({
                        ...prev,
                        [field.name]: e.target.value,
                      }))
                    }
                  >
                    {(field.options || []).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </Select>
                ) : field.type === "data_plan" ? (
                  <Select
                    id={`field-${field.name}`}
                    required={field.required}
                    value={formValues[field.name] || ""}
                    onChange={(e) =>
                      setFormValues((prev) => ({
                        ...prev,
                        [field.name]: e.target.value,
                      }))
                    }
                  >
                    {dataPlans.map((plan) => (
                      <option key={plan.code} value={plan.code}>
                        {plan.name} — {formatNaira(role === "agent" ? plan.agentPriceKobo : plan.priceKobo)}
                      </option>
                    ))}
                  </Select>
                ) : field.type === "cable_plan" ? (
                  <Select
                    id={`field-${field.name}`}
                    required={field.required}
                    value={formValues[field.name] || ""}
                    onChange={(e) =>
                      setFormValues((prev) => ({
                        ...prev,
                        [field.name]: e.target.value,
                      }))
                    }
                  >
                    {cableBouquets.map((b) => (
                      <option key={b.code} value={b.code}>
                        {b.name} — {formatNaira(role === "agent" ? b.agentPriceKobo : b.priceKobo)}
                      </option>
                    ))}
                  </Select>
                ) : (
                  <Input
                    id={`field-${field.name}`}
                    type={
                      field.type === "number" ||
                      field.type === "email" ||
                      field.type === "tel" ||
                      field.type === "date"
                        ? field.type
                        : "text"
                    }
                    required={field.required}
                    placeholder={field.placeholder}
                    value={formValues[field.name] || ""}
                    onChange={(e) =>
                      setFormValues((prev) => ({
                        ...prev,
                        [field.name]: e.target.value,
                      }))
                    }
                  />
                )}

                {field.helpText && (
                  <p className="text-xs text-muted-foreground">{field.helpText}</p>
                )}
              </div>
            ))}

            {(service.vtu_service_type === "electricity" ||
              service.vtu_service_type === "cable") && (
              <div className="space-y-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleVerifyUtility}
                  disabled={verifying}
                >
                  {verifying && <Loader2 className="h-4 w-4 animate-spin" />}
                  Verify {service.vtu_service_type === "electricity" ? "Meter" : "Smartcard"} Name
                </Button>
                {verifiedCustomer && (
                  <Alert variant="info">
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>Customer Name: <strong>{verifiedCustomer}</strong></span>
                  </Alert>
                )}
              </div>
            )}

            {service.required_documents.length > 0 && (
              <div className="border-t border-border pt-4 space-y-4">
                <h4 className="font-semibold text-sm">Required Document Uploads</h4>
                {service.required_documents.map((doc) => (
                  <div key={doc.key} className="space-y-1.5">
                    <Label htmlFor={`doc-${doc.key}`}>
                      {doc.label} {doc.required && <span className="text-destructive">*</span>}
                    </Label>
                    <Input
                      id={`doc-${doc.key}`}
                      type="file"
                      accept="application/pdf,image/jpeg,image/png,image/webp"
                      required={doc.required}
                      onChange={(e) =>
                        setDocFiles((prev) => ({
                          ...prev,
                          [doc.key]: e.target.files?.[0] || null,
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <Card className="sticky top-24">
          <CardHeader>
            <CardTitle>Order Summary</CardTitle>
            <CardDescription>{resolvedBase.appliedTierLabel}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Unit Price</span>
                <span className="font-medium">{formatNaira(estimatedUnitKobo)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Quantity</span>
                <span className="font-medium">×{quantity}</span>
              </div>
              <div className="flex justify-between border-t border-border pt-2 text-base font-bold">
                <span>Total Charge</span>
                <span className="text-primary">{formatNaira(totalKobo)}</span>
              </div>
            </div>

            <div className="rounded-xl bg-secondary/70 p-3 flex items-center justify-between text-sm">
              <span className="flex items-center gap-1.5">
                <Wallet className="h-4 w-4 text-primary" /> Wallet Balance
              </span>
              <span className="font-bold">{formatNaira(walletBalanceKobo)}</span>
            </div>

            {insufficient && (
              <Alert variant="warning">
                <div className="space-y-2">
                  <p>Insufficient balance for this order.</p>
                  <Button size="sm" variant="outline" asChild>
                    <Link href="/dashboard/wallet">Fund Wallet Now</Link>
                  </Button>
                </div>
              </Alert>
            )}

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={submitting || !service.is_available || insufficient || totalKobo <= 0}
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
              Pay {formatNaira(totalKobo)} from Wallet
            </Button>
          </CardContent>
        </Card>
      </div>
    </form>
  );
}
