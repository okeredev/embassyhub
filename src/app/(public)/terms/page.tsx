import type { Metadata } from "next";
import { getPublicSettings } from "@/lib/services/catalogue";

export const metadata: Metadata = {
  title: "Terms of Service",
};

export default async function TermsPage() {
  const { brand } = await getPublicSettings();

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-6">
      <h1 className="text-3xl font-bold">Terms of Service</h1>
      <p className="text-sm text-muted-foreground">
        Effective Date: December 2026 • {brand.name}
      </p>
      <div className="space-y-4 text-sm leading-relaxed text-foreground/90">
        <p>
          1. <strong>Account Accuracy:</strong> You must provide accurate
          information (including your phone number, email, NIN, JAMB profile code,
          meter number, or smartcard number) when submitting an order. {brand.name}{" "}
          is not liable for incorrect third-party vend destinations entered by
          the customer or API client.
        </p>
        <p>
          2. <strong>Wallet &amp; Payments:</strong> Wallet balances are held in
          Nigerian Naira (₦) solely for purchasing services on {brand.name}.
          Bank transfer deposits are credited only after verification against
          our bank statements.
        </p>
        <p>
          3. <strong>Manual Agency Services:</strong> Timelines on manual
          services (JAMB, CAC, NIMC, NYSC, Passport, Admissions) are estimates
          and depend on official third-party government/institution portal
          uptime.
        </p>
        <p>
          4. <strong>Reseller API Usage:</strong> API users must secure their
          Bearer keys, respect assigned rate limits, and refrain from abusive or
          fraudulent transactions.
        </p>
      </div>
    </div>
  );
}
