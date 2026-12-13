import type { Metadata } from "next";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { getCatalogueData } from "@/lib/services/catalogue";
import { CatalogueBrowser } from "@/components/services/catalogue-browser";

export const metadata: Metadata = {
  title: "All Services & Pricing",
  description:
    "Browse instant WAEC/NECO/JAMB e-PINs, airtime, data, electricity, cable TV, CAC registration, NIN, BVN, passport, NYSC, and school admissions.",
};

export default async function ServicesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  const params = await searchParams;
  const [{ categories, services }, session] = await Promise.all([
    getCatalogueData(),
    getCurrentSessionUser(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-4xl">
          Service Catalogue
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground max-w-2xl">
          Choose any automatic or staff-assisted service below.{" "}
          {session?.profile.role === "agent"
            ? "Agent wholesale pricing is active on your account."
            : "Sign in as an agent for discounted wholesale prices."}
        </p>
      </div>

      <CatalogueBrowser
        categories={categories}
        services={services}
        initialCategory={params.category || ""}
        initialQuery={params.q || ""}
        role={session?.profile.role}
      />
    </div>
  );
}
