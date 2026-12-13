import type { Metadata } from "next";
import { getPublicSettings } from "@/lib/services/catalogue";

export const metadata: Metadata = {
  title: "Refund Policy",
};

export default async function RefundPolicyPage() {
  const { brand } = await getPublicSettings();

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-6">
      <h1 className="text-3xl font-bold">Refund Policy</h1>
      <p className="text-sm text-muted-foreground">
        Effective Date: December 2026 • {brand.name}
      </p>
      <div className="space-y-4 text-sm leading-relaxed text-foreground/90">
        <p>
          1. <strong>Automatic VTU Failures:</strong> If an automatic transaction
          (exam PIN, airtime, data, electricity, cable TV) fails at the provider
          and is not routed to manual fulfilment, your {brand.name} wallet is
          refunded automatically and immediately.
        </p>
        <p>
          2. <strong>Manual Service Cancellations / Failures:</strong> If a
          manual order cannot be completed by our operators (for example, portal
          ineligibility or cancelled request before submission), the full fee is
          refunded directly to your wallet ledger.
        </p>
        <p>
          3. <strong>Non-Refundable Delivered Orders:</strong> Once an exam PIN,
          VTU recharge, token, or third-party portal filing has been
          successfully delivered or submitted, the transaction is final.
        </p>
      </div>
    </div>
  );
}
