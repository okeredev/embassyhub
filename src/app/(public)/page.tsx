import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Clock,
  Code2,
  ExternalLink,
  Lock,
  Zap,
} from "lucide-react";
import { BRAND_CONFIG } from "@/config/brand";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { getCatalogueData, getPublicSettings } from "@/lib/services/catalogue";
import { getCategoryImage } from "@/lib/services/images";
import { HeroCarousel } from "@/components/layout/hero-carousel";
import { ServiceCard } from "@/components/services/service-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const faqs = [
  {
    q: "How fast do I get WAEC, NECO, JAMB PINs and Utility tokens?",
    a: "Automatic products (exam scratch cards, JAMB e-PINs With/Without Mock, airtime, data, electricity tokens and Cable TV) are delivered instantly on-screen, by email, and via WhatsApp.",
  },
  {
    q: "What happens if an instant service fails or a manual request is rejected?",
    a: "Every order is backed by our wallet ledger. If an automatic API call fails or a manual job cannot be completed, your wallet is refunded automatically unless routed to manual resolution.",
  },
  {
    q: "How do I fund my wallet?",
    a: "You can fund instantly via Paystack (card, bank transfer, USSD) or send a manual bank transfer to our verified business accounts and upload your receipt for approval.",
  },
  {
    q: "How do Agent discounts and the Reseller API work?",
    a: "Verified customers can apply inside their dashboard to upgrade to an Agent account for wholesale pricing, or request Developer API access to automate orders from their own app or website.",
  },
];

export default async function HomePage() {
  const [{ brand }, { categories, services }, session] = await Promise.all([
    getPublicSettings(),
    getCatalogueData(),
    getCurrentSessionUser(),
  ]);

  const featuredServices = services.filter((s) => s.is_featured).slice(0, 9);

  return (
    <div className="space-y-20 pb-20">
      <HeroCarousel
        brandName={brand.name}
        isAuthenticated={Boolean(session)}
      />

      {/* Categories Grid (9 Dedicated Pillars — NIN & BVN separated cleanly) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <Badge variant="secondary" className="mb-2">
              {categories.length} Service Categories
            </Badge>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Browse by Category
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground mt-1">
              Exam scratch cards, JAMB (With &amp; Without Mock), CAC, NIMC/NIN,
              BVN, Government, Admissions, Telecom &amp; Office services.
            </p>
          </div>
          <Button variant="outline" asChild>
            <Link href="/services">View All {services.length} Services</Link>
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => {
            const catImg = getCategoryImage(cat.slug, cat.image_url);
            return (
              <Link
                key={cat.id}
                href={`/services?category=${cat.slug}`}
                className="group"
              >
                <Card className="h-full overflow-hidden transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-2xl">
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
                    <Image
                      src={catImg}
                      alt={cat.name}
                      fill
                      unoptimized
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <div className="pointer-events-none absolute inset-0 mirror-reflection" />
                  </div>
                  <CardHeader className="pb-1.5 pt-4">
                    <CardTitle className="text-base sm:text-lg group-hover:text-primary transition-colors">
                      {cat.name}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2">
                      {cat.description}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured Services */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <Badge variant="accent" className="mb-2">Most Ordered</Badge>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Featured &amp; Popular Services
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground mt-1">
              Transparent Naira pricing with instant wallet checkout and agent
              discounts.
            </p>
          </div>
          <Link
            href="/services"
            className="text-sm font-semibold text-primary hover:underline inline-flex items-center gap-1"
          >
            See all {services.length} services <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featuredServices.map((service) => (
            <ServiceCard
              key={service.id}
              service={service}
              role={session?.profile.role}
            />
          ))}
        </div>
      </section>

      {/* Why Choose Us & How It Works */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="glass-surface rounded-3xl p-6 sm:p-10 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Why Nigerians Trust {brand.name}
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground">
              Built for low-bandwidth mobile browsing, instant API execution,
              and complete wallet transparency.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Zap,
                title: "Instant Automated API",
                body: "Exam PINs, JAMB e-PINs, airtime, data, power tokens and cable TV vend automatically in seconds.",
              },
              {
                icon: Clock,
                title: "Tracked Cyber Café Jobs",
                body: "Track JAMB CAPS, CAC, NIN or BVN jobs from Submitted to Processing to Completed with file downloads.",
              },
              {
                icon: Lock,
                title: "Protected Ledger Wallet",
                body: "Every credit, debit and automatic refund is recorded in an immutable Naira transaction ledger.",
              },
              {
                icon: Code2,
                title: "Agent & API Reseller Ready",
                body: "Unlock wholesale agent pricing or integrate our REST API & webhooks into your own business.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-white/80 dark:border-white/10 bg-white/65 dark:bg-black/25 backdrop-blur-lg p-5 space-y-2.5 shadow-xs"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
                  <item.icon className="h-5 w-5" />
                </div>
                <h3 className="font-semibold">{item.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {item.body}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-gradient-to-r from-emerald-950 to-emerald-800 text-white p-6 sm:p-8 space-y-6">
            <h3 className="text-xl font-bold text-center">How It Works</h3>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {[
                {
                  step: "1",
                  title: "Create Account & Fund Wallet",
                  desc: "Sign up in 30 seconds and fund via Paystack or Bank Transfer.",
                },
                {
                  step: "2",
                  title: "Pick a Service & Submit Details",
                  desc: "Fill the guided form and upload any required documents safely.",
                },
                {
                  step: "3",
                  title: "Get Instant PIN or Completed File",
                  desc: "Receive PINs immediately or download your official PDF result with email & WhatsApp alerts.",
                },
              ].map((s) => (
                <div key={s.step} className="glass-dark rounded-xl p-4 flex items-start gap-3.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-400 text-slate-950 font-bold">
                    {s.step}
                  </span>
                  <div>
                    <h4 className="font-semibold">{s.title}</h4>
                    <p className="text-xs sm:text-sm text-emerald-100/85 mt-1">
                      {s.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Official Portals */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-5">
        <div>
          <h2 className="text-xl font-bold sm:text-2xl">
            Official Exam &amp; Portal Links
          </h2>
          <p className="text-sm text-muted-foreground">
            Quick access to check your results once you purchase your PIN/token.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {BRAND_CONFIG.externalPortals.map((portal) => (
            <a
              key={portal.href}
              href={portal.href}
              target="_blank"
              rel="noopener noreferrer"
              className="glass-surface flex flex-col justify-between rounded-2xl p-4 transition-all hover:-translate-y-0.5 hover:border-primary/50"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-sm">{portal.name}</span>
                <ExternalLink className="h-4 w-4 text-primary shrink-0" />
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                {portal.description}
              </p>
            </a>
          ))}
        </div>
      </section>

      {/* FAQs */}
      <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold sm:text-3xl">
            Frequently Asked Questions
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-4">
          {faqs.map((faq) => (
            <Card key={faq.q}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{faq.q}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {faq.a}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Reseller API Mirror Terminal Showcase */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#022017] via-[#063e2d] to-[#082b23] p-6 sm:p-10 text-white shadow-2xl border border-white/15">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-4">
              <Badge className="bg-amber-500/20 text-amber-200 border-amber-400/30">
                Built for Businesses &amp; Resellers
              </Badge>
              <h2 className="text-2xl font-extrabold sm:text-3xl">
                Connect Your App or Bot with Our Reseller API
              </h2>
              <p className="text-sm sm:text-base text-emerald-100/85 max-w-xl">
                Integrate WAEC/NECO/JAMB e-PINs, data, airtime, electricity,
                cable, and identity endpoints with Idempotency-Key safety,
                sandbox testing, and HMAC-SHA256 webhooks.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <Button variant="accent" size="lg" asChild>
                  <Link href="/register">Get Started Free</Link>
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  className="bg-white/10 backdrop-blur-md border-white/30 text-white hover:bg-white/20"
                  asChild
                >
                  <Link href="/developers">Explore API Docs</Link>
                </Button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="glass-dark rounded-2xl p-4 sm:p-5 font-mono text-xs text-emerald-100 space-y-2.5 overflow-x-auto">
                <div className="flex items-center justify-between border-b border-white/15 pb-2">
                  <span className="text-amber-300 font-bold">
                    POST /api/v1/orders
                  </span>
                  <span className="rounded-full bg-emerald-500/25 px-2.5 py-0.5 text-[11px] text-emerald-200">
                    201 Created · Idempotent
                  </span>
                </div>
                <pre className="leading-relaxed text-emerald-50/90">{`{
  "success": true,
  "data": {
    "order_number": "EMB-20261213-A9F21C",
    "status": "completed",
    "total_amount_kobo": 750000,
    "delivery_data": {
      "product": "jamb-utme-with-mock",
      "pin": "JMB-4829-1039-7741"
    }
  }
}`}</pre>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
