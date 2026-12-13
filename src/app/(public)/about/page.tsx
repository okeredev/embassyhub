import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { getPublicSettings } from "@/lib/services/catalogue";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn about our mission to bring fast, trustworthy cyber café, exam PIN, CAC, NIN, and utility services online across Nigeria.",
};

export default async function AboutPage() {
  const { brand } = await getPublicSettings();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="space-y-3">
        <span className="inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">
          <ShieldCheck className="h-4 w-4 text-primary" /> About {brand.name}
        </span>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Nigeria&apos;s Modern Digital Services &amp; Online Cyber Café
        </h1>
        <p className="text-base text-muted-foreground leading-relaxed">
          {brand.name} bridges everyday cyber café assistance and instant VTU
          automation in one reliable Nigerian fintech platform. Whether you are a
          JAMB/WAEC candidate, a family paying bills, a business registering with
          CAC, or an agent/developer building on our API, we keep every job
          transparent and traceable.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {[
          "Instant automated delivery for WAEC, NECO, NABTEB, NBAIS, JAMB e-PINs, airtime, data, power & TV.",
          "Trained cyber café operators handling manual JAMB CAPS uploads, CAC registrations, NIN & NYSC filings.",
          "Ledger-backed Naira wallet with automatic refunds if any service fails.",
          "Public REST API, sandbox testing & HMAC webhooks for resellers and businesses.",
        ].map((point) => (
          <Card key={point}>
            <CardContent className="p-5 flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <p className="text-sm text-foreground/90">{point}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <Button asChild>
          <Link href="/services">Explore All Services</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/contact">Contact Our Team</Link>
        </Button>
      </div>
    </div>
  );
}
