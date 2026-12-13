import Link from "next/link";
import { ExternalLink, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { BRAND_CONFIG } from "@/config/brand";
import type { BrandSetting } from "@/types";

export function Footer({ brand }: { brand: BrandSetting }) {
  return (
    <footer className="border-t border-white/60 dark:border-white/10 bg-white/75 dark:bg-card/75 backdrop-blur-xl mt-auto">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Link href="/" className="flex items-center gap-2 font-bold text-lg">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <span>{brand.name}</span>
            </Link>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {brand.tagline}. Built for Nigerian students, families, businesses,
              agents and developers.
            </p>
            <div className="space-y-1.5 text-xs text-muted-foreground pt-1">
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>{brand.support_phone}</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>{brand.support_email}</span>
              </p>
              <p className="flex items-start gap-2">
                <MapPin className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                <span>{brand.address}</span>
              </p>
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-3">Popular Services</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/services?category=exam-pins" className="hover:text-primary">
                  WAEC & NECO Scratch Cards
                </Link>
              </li>
              <li>
                <Link href="/services?category=jamb-services" className="hover:text-primary">
                  JAMB e-PINs & CAPS Upload
                </Link>
              </li>
              <li>
                <Link href="/services?category=cac-services" className="hover:text-primary">
                  CAC Business Registration
                </Link>
              </li>
              <li>
                <Link href="/services?category=nimc-identity" className="hover:text-primary">
                  NIN & BVN Services
                </Link>
              </li>
              <li>
                <Link href="/services?category=telecom-bills" className="hover:text-primary">
                  Airtime, Data, Electricity & TV
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-3">Official Portals</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {BRAND_CONFIG.externalPortals.map((portal) => (
                <li key={portal.href}>
                  <a
                    href={portal.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 hover:text-primary"
                  >
                    <span>{portal.name}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-3">Company & Legal</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/about" className="hover:text-primary">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-primary">
                  Contact Support
                </Link>
              </li>
              <li>
                <Link href="/developers" className="hover:text-primary">
                  Developer & Reseller API
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-primary">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-primary">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/refund-policy" className="hover:text-primary">
                  Refund Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-border pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <p>
            © {new Date().getFullYear()} {brand.name}. All rights reserved.
          </p>
          <p>All amounts processed in Nigerian Naira (₦). Secured by Paystack & Supabase.</p>
        </div>
      </div>
    </footer>
  );
}
