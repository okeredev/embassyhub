import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  Building2,
  CheckCircle2,
  Clock,
  Code2,
  ExternalLink,
  FileText,
  GraduationCap,
  IdCard,
  Landmark,
  Lock,
  School,
  ShieldCheck,
  Smartphone,
  Wallet,
  Zap,
} from "lucide-react";
import { BRAND_CONFIG } from "@/config/brand";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { getCatalogueData, getPublicSettings } from "@/lib/services/catalogue";
import { ServiceCard } from "@/components/services/service-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function CategoryIcon({ name }: { name: string | null }) {
  const cls = "h-5 w-5 text-primary";
  switch (name) {
    case "GraduationCap":
      return <GraduationCap className={cls} />;
    case "BookOpenCheck":
      return <BookOpenCheck className={cls} />;
    case "Building2":
      return <Building2 className={cls} />;
    case "IdCard":
      return <IdCard className={cls} />;
    case "Landmark":
      return <Landmark className={cls} />;
    case "School":
      return <School className={cls} />;
    case "Smartphone":
      return <Smartphone className={cls} />;
    default:
      return <FileText className={cls} />;
  }
}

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
    <div className="space-y-16 pb-16">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-3xl space-y-6">
            <Badge className="bg-amber-500/20 text-amber-200 border-amber-400/30 px-3 py-1">
              Trusted Online Cyber Café & Reseller Marketplace
            </Badge>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl leading-tight">
              Exam PINs, JAMB, CAC, NIN &amp; Bills — Done Fast From Your Phone.
            </h1>
            <p className="text-base sm:text-lg text-emerald-100/90 leading-relaxed max-w-2xl">
              {brand.name} helps Nigerian students, families, businesses, and
              agents buy instant WAEC/NECO/JAMB PINs, airtime, data, electricity
              &amp; cable TV — and complete manual cyber café jobs without
              queuing.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button size="lg" variant="accent" asChild>
                <Link href="/services">
                  Browse All Services <ArrowRight className="h-5 w-5" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="bg-white/10 text-white border-white/25 hover:bg-white/20"
                asChild
              >
                <Link href={session ? "/dashboard/wallet" : "/register"}>
                  {session ? "Fund Wallet" : "Create Free Account"}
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

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6 text-xs sm:text-sm text-emerald-100">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-amber-400 shrink-0" />
                <span>Instant VTU Delivery</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-amber-400 shrink-0" />
                <span>Accredited Staff</span>
              </div>
              <div className="flex items-center gap-2">
                <Wallet className="h-4 w-4 text-amber-400 shrink-0" />
                <span>Auto Wallet Refunds</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-amber-400 shrink-0" />
                <span>Agent Discounts</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Grid */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Service Categories
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground mt-1">
              Everything from instant scratch cards to CAC registration and
              university admissions.
            </p>
          </div>
          <Button variant="outline" asChild>
            <Link href="/services">View Full Catalogue</Link>
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((cat) => {
            const count = services.filter(
              (s) => s.category_id === cat.id || s.category?.slug === cat.slug
            ).length;
            return (
              <Link key={cat.id} href={`/services?category=${cat.slug}`}>
                <Card className="h-full transition-all hover:border-primary/50 hover:shadow-md">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary">
                        <CategoryIcon name={cat.icon} />
                      </span>
                      <Badge variant="outline">{count} services</Badge>
                    </div>
                    <CardTitle className="text-base pt-3">{cat.name}</CardTitle>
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
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Featured &amp; Popular Services
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground mt-1">
              Transparent Naira pricing with instant wallet checkout.
            </p>
          </div>
          <Link
            href="/services"
            className="text-sm font-semibold text-primary hover:underline inline-flex items-center gap-1"
          >
            See all services <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
      <section className="border-y border-border bg-card py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Why Nigerians Trust {brand.name}
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground">
              Built for low-bandwidth mobile browsing, fast turnarounds, and
              complete financial transparency.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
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
                className="rounded-xl border border-border bg-background p-5 space-y-2.5"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-primary">
                  <item.icon className="h-5 w-5" />
                </div>
                <h3 className="font-semibold">{item.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {item.body}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-border bg-secondary/40 p-6 sm:p-8 space-y-6">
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
                <div key={s.step} className="flex items-start gap-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold">
                    {s.step}
                  </span>
                  <div>
                    <h4 className="font-semibold">{s.title}</h4>
                    <p className="text-sm text-muted-foreground mt-1">
                      {s.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* External Official Portals */}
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
              className="flex flex-col justify-between rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary"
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

      {/* Final CTA */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-primary px-6 py-10 sm:px-12 text-primary-foreground flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <h2 className="text-2xl font-bold sm:text-3xl">
              Ready to skip cyber café queues?
            </h2>
            <p className="text-sm sm:text-base text-emerald-100 max-w-xl">
              Open a free wallet today, earn agent discounts as a reseller, or
              connect your business with our Reseller API.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0 w-full md:w-auto">
            <Button variant="accent" size="lg" asChild>
              <Link href="/register">Get Started Free</Link>
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="bg-transparent border-white/40 text-white hover:bg-white/10"
              asChild
            >
              <Link href="/developers">Read API Docs</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
