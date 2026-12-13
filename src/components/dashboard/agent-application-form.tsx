"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Award, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function AgentApplicationForm() {
  const router = useRouter();
  const [businessName, setBusinessName] = React.useState("");
  const [businessAddress, setBusinessAddress] = React.useState("");
  const [expectedMonthlyVolume, setExpectedMonthlyVolume] = React.useState("₦100,000 - ₦500,000");
  const [reason, setReason] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/agent-applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessName,
          businessAddress,
          expectedMonthlyVolume,
          reason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Application failed");
        return;
      }
      toast.success("Agent application submitted! We will review it shortly.");
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="max-w-xl">
      <CardHeader>
        <CardTitle>Apply to Become an Agent / Reseller</CardTitle>
        <CardDescription>
          Agents receive discounted wholesale pricing across exam PINs, JAMB,
          CAC, NIN, airtime, data, and utility bills.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="ag-biz">Cyber Café / Business Name</Label>
            <Input
              id="ag-biz"
              placeholder="e.g. Chinedu Digital Solutions"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ag-addr">Business Location / Address</Label>
            <Input
              id="ag-addr"
              placeholder="e.g. Opposite UNIPORT Abuja Campus, Port Harcourt"
              value={businessAddress}
              onChange={(e) => setBusinessAddress(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ag-vol">Estimated Monthly Volume</Label>
            <Input
              id="ag-vol"
              value={expectedMonthlyVolume}
              onChange={(e) => setExpectedMonthlyVolume(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ag-reason">Why would you like to become an agent?</Label>
            <Textarea
              id="ag-reason"
              placeholder="Tell us what services you resell to customers..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
            />
          </div>
          <Button type="submit" disabled={submitting}>
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Award className="h-4 w-4" />
            )}
            Submit Agent Application
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
