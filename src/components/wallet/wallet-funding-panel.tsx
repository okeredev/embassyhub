"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Building2,
  CheckCircle2,
  Copy,
  CreditCard,
  Loader2,
  UploadCloud,
} from "lucide-react";
import { calculatePaystackFeeKobo } from "@/lib/payments/paystack";
import { formatNaira } from "@/lib/utils/currency";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Alert } from "@/components/ui/alert";
import type { BankAccountSetting, PaystackConfigSetting } from "@/types";

export function WalletFundingPanel({
  paystackConfig,
  bankAccounts,
  paystackRefToVerify,
}: {
  paystackConfig: PaystackConfigSetting;
  bankAccounts: BankAccountSetting[];
  paystackRefToVerify?: string;
}) {
  const router = useRouter();
  const [amountNaira, setAmountNaira] = React.useState("2000");
  const [psLoading, setPsLoading] = React.useState(false);
  const [verifying, setVerifying] = React.useState(Boolean(paystackRefToVerify));

  // Bank transfer states
  const [selectedBank, setSelectedBank] = React.useState(
    bankAccounts[0]
      ? `${bankAccounts[0].bank_name} - ${bankAccounts[0].account_number}`
      : ""
  );
  const [btAmount, setBtAmount] = React.useState("5000");
  const [senderName, setSenderName] = React.useState("");
  const [senderBank, setSenderBank] = React.useState("");
  const [proofFile, setProofFile] = React.useState<File | null>(null);
  const [btLoading, setBtLoading] = React.useState(false);

  React.useEffect(() => {
    if (!paystackRefToVerify) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          `/api/paystack/verify?reference=${encodeURIComponent(paystackRefToVerify)}`
        );
        const data = await res.json();
        if (!cancelled) {
          if (res.ok && data.success) {
            toast.success("Paystack payment verified and credited to your wallet!");
            router.replace("/dashboard/wallet");
            router.refresh();
          } else {
            toast.error(data.error || "Could not verify Paystack payment");
          }
        }
      } catch {
        if (!cancelled) toast.error("Network error verifying payment");
      } finally {
        if (!cancelled) setVerifying(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [paystackRefToVerify, router]);

  const parsedNaira = Number(amountNaira);
  const amountKobo = Number.isFinite(parsedNaira) && parsedNaira > 0
    ? Math.round(parsedNaira * 100)
    : 0;
  const feeKobo = calculatePaystackFeeKobo(amountKobo, paystackConfig);
  const totalChargeKobo = amountKobo + feeKobo;

  async function handlePaystackFund(e: React.FormEvent) {
    e.preventDefault();
    setPsLoading(true);
    try {
      const res = await fetch("/api/paystack/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amountNaira: Number(amountNaira) }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to start Paystack payment");
        return;
      }
      if (data.authorizationUrl) {
        window.location.href = data.authorizationUrl;
      }
    } catch {
      toast.error("Network error starting Paystack payment");
    } finally {
      setPsLoading(false);
    }
  }

  async function handleBankTransferSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!proofFile) {
      toast.error("Please select your payment receipt screenshot or PDF.");
      return;
    }

    setBtLoading(true);
    try {
      const fd = new FormData();
      fd.set("amountNaira", btAmount);
      fd.set("bankAccountLabel", selectedBank || "Primary Business Account");
      fd.set("senderName", senderName);
      fd.set("senderBank", senderBank);
      fd.set("proof", proofFile);

      const res = await fetch("/api/wallet/bank-transfer", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to submit transfer");
        return;
      }
      toast.success(
        "Transfer submitted! An admin will verify your proof and credit your wallet."
      );
      setSenderName("");
      setSenderBank("");
      setProofFile(null);
      router.refresh();
    } catch {
      toast.error("Network error uploading transfer proof");
    } finally {
      setBtLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      {verifying && (
        <Alert variant="info">
          <Loader2 className="h-4 w-4 animate-spin shrink-0 mt-0.5" />
          <span>Verifying your Paystack payment ({paystackRefToVerify})...</span>
        </Alert>
      )}

      <Tabs defaultValue="paystack" className="w-full">
        <TabsList className="w-full sm:w-auto">
          <TabsTrigger value="paystack" className="gap-1.5">
            <CreditCard className="h-4 w-4" /> Instant Paystack
          </TabsTrigger>
          <TabsTrigger value="bank_transfer" className="gap-1.5">
            <Building2 className="h-4 w-4" /> Bank Transfer
          </TabsTrigger>
        </TabsList>

        <TabsContent value="paystack">
          <Card>
            <CardHeader>
              <CardTitle>Fund Instantly via Paystack</CardTitle>
              <CardDescription>
                Pay securely with Card, Bank Transfer, OPay, or USSD. Wallet is
                credited automatically.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handlePaystackFund} className="space-y-4 max-w-md">
                <div className="space-y-1.5">
                  <Label htmlFor="ps-amount">Amount to Credit (₦)</Label>
                  <Input
                    id="ps-amount"
                    type="number"
                    min={paystackConfig.min_funding_kobo / 100}
                    max={paystackConfig.max_funding_kobo / 100}
                    step="100"
                    value={amountNaira}
                    onChange={(e) => setAmountNaira(e.target.value)}
                    required
                  />
                  <div className="flex gap-2 flex-wrap pt-1">
                    {[1000, 2000, 5000, 10000].map((preset) => (
                      <Button
                        key={preset}
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setAmountNaira(String(preset))}
                      >
                        ₦{preset.toLocaleString("en-NG")}
                      </Button>
                    ))}
                  </div>
                </div>

                {amountKobo > 0 && (
                  <div className="rounded-xl border border-border bg-muted/50 p-3.5 text-sm space-y-1">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Wallet Credit</span>
                      <span className="font-medium">{formatNaira(amountKobo, { showDecimals: true })}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        Gateway Fee {paystackConfig.fee_pass_through ? "" : "(Absorbed)"}
                      </span>
                      <span className="font-medium">{formatNaira(feeKobo, { showDecimals: true })}</span>
                    </div>
                    <div className="flex justify-between border-t border-border pt-1.5 font-bold">
                      <span>Total to Pay</span>
                      <span className="text-primary">{formatNaira(totalChargeKobo, { showDecimals: true })}</span>
                    </div>
                  </div>
                )}

                <Button type="submit" disabled={psLoading || amountKobo <= 0} className="w-full">
                  {psLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CreditCard className="h-4 w-4" />
                  )}
                  Continue to Paystack
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="bank_transfer">
          <Card>
            <CardHeader>
              <CardTitle>Manual Bank Transfer</CardTitle>
              <CardDescription>
                Transfer to any verified business account below and upload your
                receipt for admin approval.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {bankAccounts.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {bankAccounts.map((bank) => (
                    <div
                      key={bank.id}
                      className="rounded-xl border border-border bg-secondary/40 p-4 space-y-1"
                    >
                      <div className="text-xs font-semibold text-primary">
                        {bank.bank_name}
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-lg font-bold tracking-wider">
                          {bank.account_number}
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            navigator.clipboard?.writeText(bank.account_number);
                            toast.success("Account number copied");
                          }}
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {bank.account_name}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <Alert variant="warning">
                  No bank accounts configured yet. Use Paystack or contact support.
                </Alert>
              )}

              <form onSubmit={handleBankTransferSubmit} className="space-y-4 max-w-lg">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="bt-amount">Amount Sent (₦)</Label>
                    <Input
                      id="bt-amount"
                      type="number"
                      min={500}
                      value={btAmount}
                      onChange={(e) => setBtAmount(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="bt-bank">Destination Account</Label>
                    <Select
                      id="bt-bank"
                      value={selectedBank}
                      onChange={(e) => setSelectedBank(e.target.value)}
                    >
                      {bankAccounts.map((b) => {
                        const label = `${b.bank_name} - ${b.account_number}`;
                        return (
                          <option key={b.id} value={label}>
                            {label}
                          </option>
                        );
                      })}
                      {bankAccounts.length === 0 && (
                        <option value="Primary Business Account">
                          Primary Business Account
                        </option>
                      )}
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="bt-sender-name">Sender Account Name</Label>
                    <Input
                      id="bt-sender-name"
                      placeholder="e.g. Chinedu Okafor"
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="bt-sender-bank">Sender Bank</Label>
                    <Input
                      id="bt-sender-bank"
                      placeholder="e.g. Access Bank / OPay"
                      value={senderBank}
                      onChange={(e) => setSenderBank(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="bt-proof">
                    Upload Payment Receipt (JPG, PNG, WebP, or PDF, max 10MB)
                  </Label>
                  <Input
                    id="bt-proof"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                    required
                  />
                  {proofFile && (
                    <p className="text-xs text-primary flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Selected: {proofFile.name}
                    </p>
                  )}
                </div>

                <Button type="submit" disabled={btLoading} className="w-full sm:w-auto">
                  {btLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <UploadCloud className="h-4 w-4" />
                  )}
                  Submit Transfer for Verification
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
