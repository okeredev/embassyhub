"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  ShieldCheck,
  Sparkles,
  Wallet,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface SlideConfig {
  badge: string;
  headline: string;
  highlight: string;
  description: string;
  cards: Array<{
    title: string;
    slug: string;
    priceLabel: string;
    image: string;
  }>;
}

const HERO_SLIDES: SlideConfig[] = [
  {
    badge: "Instant Result Checker Scratch Cards",
    headline: "Purchase Nigerian",
    highlight: "Result Checker Pins",
    description:
      "Get authentic WAEC, NECO, NABTEB, and NBAIS result checker PINs & serial numbers delivered immediately on-screen, by email, and WhatsApp.",
    cards: [
      {
        title: "WAEC Scratch Card",
        slug: "waec-result-checker-pin",
        priceLabel: "₦3,800",
        image: "/images/cards/waec-result-checker-pin.svg",
      },
      {
        title: "NECO Result Token",
        slug: "neco-result-checker-pin",
        priceLabel: "₦1,400",
        image: "/images/cards/neco-result-checker-pin.svg",
      },
      {
        title: "NABTEB Scratch Card",
        slug: "nabteb-result-checker-pin",
        priceLabel: "₦1,300",
        image: "/images/cards/nabteb-result-checker-pin.svg",
      },
      {
        title: "NBAIS Scratch Card",
        slug: "nbais-result-checker-pin",
        priceLabel: "₦1,500",
        image: "/images/cards/nbais-result-checker-pin.svg",
      },
    ],
  },
  {
    badge: "Accredited JAMB Online Services",
    headline: "JAMB Online",
    highlight: "e-PINs & CAPS Processing",
    description:
      "Buy UTME With Mock, UTME Without Mock, Direct Entry & Trial-Testing Mock e-PINs, or request O'Level upload, Original Result & Admission Letter printing.",
    cards: [
      {
        title: "JAMB e-PIN (UTME With Mock)",
        slug: "jamb-epin-utme-with-mock",
        priceLabel: "₦7,700",
        image: "/images/cards/jamb-epin-utme-with-mock.svg",
      },
      {
        title: "JAMB e-PIN (UTME Without Mock)",
        slug: "jamb-epin-utme-no-mock",
        priceLabel: "₦6,200",
        image: "/images/cards/jamb-epin-utme-no-mock.svg",
      },
      {
        title: "JAMB e-PIN (Direct Entry)",
        slug: "jamb-epin-direct-entry",
        priceLabel: "₦5,700",
        image: "/images/cards/jamb-epin-direct-entry.svg",
      },
      {
        title: "JAMB O'Level Upload",
        slug: "jamb-olevel-upload",
        priceLabel: "₦1,500",
        image: "/images/cards/jamb-olevel-upload.svg",
      },
    ],
  },
  {
    badge: "VTU Automation, CAC, NIN & BVN",
    headline: "Cheap Data, Bills,",
    highlight: "CAC, NIN & BVN",
    description:
      "Top up MTN, Airtel, Glo & 9mobile airtime/data, pay prepaid electricity & Cable TV, or handle CAC registration, NIN slips & BVN retrieval in one wallet.",
    cards: [
      {
        title: "Data Subscriptions",
        slug: "data-bundles",
        priceLabel: "From ₦180",
        image: "/images/cards/data-bundles.svg",
      },
      {
        title: "Electricity Tokens",
        slug: "electricity-bill-payment",
        priceLabel: "All DisCos",
        image: "/images/cards/electricity-bill-payment.svg",
      },
      {
        title: "NIN Premium Slip",
        slug: "nin-slip-printing",
        priceLabel: "₦1,500",
        image: "/images/cards/nin-slip-printing.svg",
      },
      {
        title: "BVN Retrieval & Slip",
        slug: "bvn-retrieval",
        priceLabel: "₦2,000",
        image: "/images/cards/bvn-retrieval.svg",
      },
    ],
  },
];

export function HeroCarousel({
  brandName,
  isAuthenticated,
}: {
  brandName: string;
  isAuthenticated: boolean;
}) {
  const [index, setIndex] = React.useState(0);
  const slide = HERO_SLIDES[index];

  React.useEffect(() => {
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="relative overflow-hidden border-b border-white/15 bg-gradient-to-br from-[#022017] via-[#063e2d] to-[#082b23] text-white">
      <div className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-emerald-400/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 right-0 h-96 w-96 rounded-full bg-amber-400/15 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          {/* Left Narrative */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur-md border border-white/25 px-3.5 py-1.5 text-xs font-semibold text-amber-200">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              {slide.badge}
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl leading-[1.12]">
              {slide.headline}
              <br />
              <span className="bg-gradient-to-r from-emerald-200 via-white to-amber-300 bg-clip-text text-transparent">
                {slide.highlight}
              </span>
            </h1>

            <p className="text-base sm:text-lg text-emerald-100/85 leading-relaxed max-w-xl">
              {slide.description}
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <Button size="lg" variant="accent" asChild className="shadow-lg">
                <Link href="/services">
                  Browse All Services <ArrowRight className="h-5 w-5" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="bg-white/10 backdrop-blur-md text-white border-white/25 hover:bg-white/20"
                asChild
              >
                <Link href={isAuthenticated ? "/dashboard" : "/register"}>
                  {isAuthenticated ? "Open Dashboard" : "Get Started Free"}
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

            {/* Slide Controls */}
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                aria-label="Previous slide"
                onClick={() =>
                  setIndex(
                    (i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length
                  )
                }
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 border border-white/20 hover:bg-white/20 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <div className="flex items-center gap-2">
                {HERO_SLIDES.map((s, idx) => (
                  <button
                    key={s.badge}
                    type="button"
                    aria-label={`Slide ${idx + 1}: ${s.highlight}`}
                    onClick={() => setIndex(idx)}
                    className={`h-2.5 rounded-full transition-all cursor-pointer ${
                      idx === index
                        ? "w-8 bg-amber-400"
                        : "w-2.5 bg-white/30 hover:bg-white/50"
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                aria-label="Next slide"
                onClick={() => setIndex((i) => (i + 1) % HERO_SLIDES.length)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 border border-white/20 hover:bg-white/20 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
              {[
                { icon: Zap, label: "Instant Delivery" },
                { icon: ShieldCheck, label: "API Powered" },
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

          {/* Right Mirror-Glass Service Cards Preview */}
          <div className="lg:col-span-6">
            <div className="glass-dark relative rounded-3xl p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between text-xs text-emerald-100/90 px-1">
                <span className="font-semibold">{brandName} Quick Showcase</span>
                <span className="rounded-full bg-emerald-500/25 border border-emerald-400/35 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                  Live Service Cards
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {slide.cards.map((c) => (
                  <Link
                    key={c.slug}
                    href={`/services/${c.slug}`}
                    className="group rounded-2xl overflow-hidden bg-white/10 border border-white/25 hover:border-amber-300/70 transition-all hover:-translate-y-0.5"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden">
                      <Image
                        src={c.image}
                        alt={c.title}
                        fill
                        priority
                        unoptimized
                        sizes="(max-width: 1024px) 50vw, 25vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="px-3 py-2 flex items-center justify-between gap-2 bg-black/25 backdrop-blur-md">
                      <span className="text-xs font-semibold text-white truncate">
                        {c.title}
                      </span>
                      <span className="text-[11px] font-bold text-amber-300 shrink-0">
                        {c.priceLabel}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
