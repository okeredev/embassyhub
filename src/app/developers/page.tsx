import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Code2, ShieldCheck } from "lucide-react";
import { buildOpenApiSpec } from "@/lib/api-v1/openapi";
import { getPublicSettings } from "@/lib/services/catalogue";
import { OpenApiDocsViewer } from "@/components/developer/openapi-docs-viewer";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Developer Reseller API & OpenAPI Docs",
  description:
    "Connect your app or bot to our Nigerian e-Services & VTU Reseller API with idempotent orders, sandbox testing, and HMAC webhooks.",
};

export default async function DevelopersDocsPage() {
  const [{ brand }, session] = await Promise.all([
    getPublicSettings(),
    getCurrentSessionUser(),
  ]);
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const spec = buildOpenApiSpec(baseUrl);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        brandName={brand.name}
        user={
          session
            ? {
                fullName: session.profile.full_name || session.email,
                role: session.profile.role,
                walletBalanceKobo: session.walletBalanceKobo,
              }
            : null
        }
      />

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#022017] via-[#063e2d] to-[#082b23] text-white p-6 sm:p-10 shadow-2xl border border-white/15">
          <div className="pointer-events-none absolute inset-0 mirror-reflection" />
          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 px-3 py-1 text-xs font-semibold">
                <Code2 className="h-4 w-4 text-amber-400" /> OpenAPI 3.1 Reseller API
              </div>
              <h1 className="text-3xl font-extrabold sm:text-4xl">
                Build on {brand.name}&apos;s Reseller API
              </h1>
              <p className="text-sm sm:text-base text-emerald-100 max-w-2xl">
                Sell WAEC/NECO/JAMB e-PINs, airtime, data, electricity, cable TV,
                CAC, NIN and BVN services directly inside your app, paid
                automatically from your Naira wallet.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Button variant="accent" asChild>
                  <Link href="/dashboard/developer">
                    <ShieldCheck className="h-4 w-4" /> Get API Keys
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  className="bg-white/10 backdrop-blur-md border-white/25 text-white hover:bg-white/20"
                  asChild
                >
                  <a href="/api/openapi.json" target="_blank" rel="noopener noreferrer">
                    Download OpenAPI JSON
                  </a>
                </Button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="glass-dark rounded-2xl p-4 font-mono text-xs text-emerald-100 space-y-2 overflow-x-auto">
                <div className="flex items-center justify-between border-b border-white/15 pb-2">
                  <span className="text-amber-300 font-bold">Authorization</span>
                  <span className="text-emerald-300">Bearer sk_live_...</span>
                </div>
                <pre className="leading-relaxed">{`GET /api/v1/services
GET /api/v1/balance
POST /api/v1/orders
  Idempotency-Key: ord-1001
  X-RateLimit-Remaining: 59`}</pre>
              </div>
            </div>
          </div>
        </div>

        <OpenApiDocsViewer spec={spec} baseUrl={baseUrl} />
      </main>

      <Footer brand={brand} />
    </div>
  );
}
