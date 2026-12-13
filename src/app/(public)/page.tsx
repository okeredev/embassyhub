import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Code2,
  ExternalLink,
  Lock,
  ShieldCheck,
  Sparkles,
  Wallet,
  Zap,
} from "lucide-react";
import { BRAND_CONFIG } from "@/config/brand";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { getCatalogueData, getPublicSettings } from "@/lib/services/catalogue";
import { getCategoryImage } from "@/lib/services/images";
import { ServiceCard } from "@/components/services/service-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const faqs = [
  {
    q: "How fast do I get WAEC, NECO, JAMB PINs and Utility tokens?",
    a: "Automatic products (exam scratch cards, JAMB e-PINs, airtime, data, electricity tokens and Cable TV) are delivered instantly on-screen, by email, and via WhatsApp.",
  },
  {
    q: "What happens if an instant service fails or a manual request is rejected?",
    a: "Every order is backed by our wallet ledger. If an automatic VTU call fails or a manual job cannot be completed, your wallet is refunded automatically unless routed to manual resolution.",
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

  const featuredServices = services.filter((s) => s.is_featured).slice(0, 6);

  return (
    <div className="space-y-20 pb-20">
      {/* Modern Glassmorphic Fintech Hero */}
      <section className="relative overflow-hidden border-b border-white/15 bg-gradient-to-br from-[#032419] via-[#064331] to-[#082c24] text-white">
        <div className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-emerald-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-0 h-96 w-96 rounded-full bg-amber-400/15 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 px-3.5 py-1.5 text-xs font-semibold text-amber-200 shadow-xs">
                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                Nigeria&apos;s Premier Online Cyber Café &amp; VTU Hub
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl leading-[1.12]">
                Exam PINs, JAMB, CAC, NIN &amp; Bills —{" "}
                <span className="bg-gradient-to-r from-emerald-200 via-white to-amber-200 bg-clip-text text-transparent">
                  Done Fast From Your Phone.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-emerald-100/85 leading-relaxed max-w-xl">
                {brand.name} combines instant automated VTU delivery with
                accredited cyber café specialists. Fund your Naira wallet once
                and handle WAEC, JAMB, CAC, NIN, electricity, and data without
                queues.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <Button size="lg" variant="accent" asChild className="shadow-lg">
                  <Link href="/services">
                    Explore Services <ArrowRight className="h-5 w-5" />
                  </Link>
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="bg-white/10 backdrop-blur-md text-white border-white/25 hover:bg-white/20"
                  asChild
                >
                  <Link href={session ? "/dashboard" : "/register"}>
                    {session ? "Open Dashboard" : "Create Free Wallet"}
                  </Link>
                </Button>
                <Button
                  size="lg"
                  variant="ghost"
                  className="text-emerald-100 hover:text-white hover:bg-white/10"
                  asChild
                >
                  <Link href="/developers">
                    <Code2 className="h-5 w-5" /> Reseller API
                  </Link>
                </Button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-4">
                {[
                  { icon: Zap, label: "Instant VTU" },
                  { icon: ShieldCheck, label: "Staff Assisted" },
                  { icon: Wallet, label: "Auto Refunds" },
                  { icon: CheckCircle2, label: "Agent Pricing" },
                ].map((pill) => (
                  <div
                    key={pill.label}
                    className="glass-dark rounded-xl px-3 py-2 flex items-center gap-2 text-xs font-medium text-emerald-50"
                  >
                    <pill.icon className="h-4 w-4 text-amber-400 shrink-0" />
                    <span>{pill.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="glass-dark relative rounded-3xl p-3 sm:p-4">
                <div className="relative overflow-hidden rounded-2xl aspect-[16/10] bg-emerald-950">
                  <Image
                    src="/images/hero-banner.jpg"
                    alt={`${brand.name} digital wallet and services showcase`}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/65 via-transparent to-transparent" />
                </div>

                {/* Floating Mirror Status Strip */}
                <div className="mt-3 grid grid-cols-3 gap-2 sm:gap-3">
                  <div className="rounded-xl bg-white/10 backdrop-blur-md border border-white/20 px-3 py-2.5 text-center">
                    <div className="text-sm sm:text-base font-bold text-white">50+</div>
                    <div className="text-[11px] text-emerald-100/80">Digital Services</div>
                  </div>
                  <div className="rounded-xl bg-white/10 backdrop-blur-md border border-white/20 px-3 py-2.5 text-center">
                    <div className="text-sm sm:text-base font-bold text-amber-300">Instant</div>
                    <div className="text-[11px] text-emerald-100/80">PIN &amp; Token Vend</div>
                  </div>
                  <div className="rounded-xl bg-white/10 backdrop-blur-md border border-white/20 px-3 py-2.5 text-center">
                    <div className="text-sm sm:text-base font-bold text-emerald-300">24/7</div>
                    <div className="text-[11px] text-emerald-100/80">Reseller API</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Grid with Dedicated Artwork */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <Badge variant="secondary" className="mb-2">8 Service Pillars</Badge>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Browse by Category
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground mt-1">
              Everything from instant scratch cards to CAC incorporation and
              university admissions.
            </p>
          </div>
          <Button variant="outline" asChild>
            <Link href="/services">View Full Catalogue</Link>
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((cat) => {
            const count = services.filter(
              (s) => s.category_id === cat.id || s.category?.slug === cat.slug
            ).length;
            const catImg = getCategoryImage(cat.slug, cat.image_url);
            return (
              <Link
                key={cat.id}
                href={`/services?category=${cat.slug}`}
                className="group"
              >
                <Card className="h-full overflow-hidden transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-xl">
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
                    <Image
                      src={catImg}
                      alt={cat.name}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      unoptimized={catImg.endsWith(".svg")}
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
                    <div className="absolute top-2.5 right-2.5">
                      <span className="rounded-full bg-white/80 dark:bg-black/65 backdrop-blur-md px-2.5 py-0.5 text-[11px] font-semibold border border-white/50">
                        {count} services
                      </span>
                    </div>
                  </div>
                  <CardHeader className="pb-1.5 pt-4">
                    <CardTitle className="text-base group-hover:text-primary transition-colors">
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

      {/* Featured Services with Individual Service Artwork */}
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
            See all services <ArrowRight className="h-4 w-4" />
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

      {/* Why Choose Us & How It Works (Glassmorphic Surface) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="glass-surface rounded-3xl p-6 sm:p-10 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Why Nigerians Trust {brand.name}
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground">
              Designed for speed on mobile networks, mirror-clear pricing, and
              rock-solid financial accountability.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Zap,
                title: "Instant Automated VTU",
                body: "Exam PINs, airtime, data, power tokens and cable TV vend automatically in seconds.",
              },
              {
                icon: Clock,
                title: "Tracked Manual Jobs",
                body: "Watch your JAMB, CAC or NIN job move from Submitted to Processing to Completed with file downloads.",
              },
              {
                icon: Lock,
                title: "Protected Ledger Wallet",
                body: "Every credit, debit and automatic refund is recorded in an immutable Naira transaction ledger.",
              },
              {
                icon: Code2,
                title: "Agent & API Reseller Ready",
                body: "Upgrade to wholesale agent pricing or integrate our REST API & webhooks into your own business.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-white/70 dark:border-white/10 bg-white/60 dark:bg-black/25 backdrop-blur-lg p-5 space-y-2.5 shadow-xs"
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

          <div className="rounded-2xl bg-gradient-to-r from-emerald-900 to-emerald-800 text-white p-6 sm:p-8 space-y-6">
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
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-500 text-slate-950 font-bold">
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

      {/* Official External Portals */}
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

      {/* Reseller API + CTA Glass Showcase */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#04241a] via-[#063f2e] to-[#0a271f] p-6 sm:p-10 text-white shadow-2xl border border-white/15">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <Badge className="bg-amber-500/20 text-amber-200 border-amber-400/30">
                Built for Businesses &amp; Developers
              </Badge>
              <h2 className="text-2xl font-extrabold sm:text-3xl">
                Ready to skip cyber café queues or integrate our Reseller API?
              </h2>
              <p className="text-sm sm:text-base text-emerald-100/85 max-w-xl">
                Open a free Naira wallet today, unlock Agent wholesale rates, or
                connect your app via our OpenAPI 3.1 REST API with sandbox keys
                and HMAC webhooks.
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
            <div className="lg:col-span-5">
              <div className="glass-dark rounded-2xl p-2.5 overflow-hidden">
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl">
                  <Image
                    src="/images/svc-api.jpg"
                    alt="Reseller API & Webhooks architecture visual"
                    fill
                    sizes="(max-width: 1024px) 100vw, 40vw"
                    className="object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
