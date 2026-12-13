import type { Metadata } from "next";
import { getPublicSettings } from "@/lib/services/catalogue";

export const metadata: Metadata = {
  title: "Privacy Policy",
};

export default async function PrivacyPage() {
  const { brand } = await getPublicSettings();

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-6">
      <h1 className="text-3xl font-bold">Privacy Policy</h1>
      <p className="text-sm text-muted-foreground">
        Effective Date: December 2026 • {brand.name}
      </p>
      <div className="space-y-4 text-sm leading-relaxed text-foreground/90">
        <p>
          1. <strong>Data We Collect:</strong> We collect your name, email,
          phone number, order form details, and uploaded documents solely to
          fulfil requested digital, examination, corporate, or identity services.
        </p>
        <p>
          2. <strong>Document Security:</strong> Uploaded IDs, academic slips,
          and payment proofs are stored in private encrypted storage buckets and
          accessed strictly via short-lived signed URLs by you and authorized
          fulfilment staff.
        </p>
        <p>
          3. <strong>Data Protection:</strong> In line with the Nigeria Data
          Protection Act (NDPA), we never sell your personal information to
          third-party marketers. You can contact {brand.support_email} for data
          inquiries.
        </p>
      </div>
    </div>
  );
}
