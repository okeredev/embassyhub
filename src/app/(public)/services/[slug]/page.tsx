import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileUp,
  UserCheck,
  Wallet,
  Zap,
} from "lucide-react";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { resolveServicePriceKobo } from "@/lib/pricing";
import { getServiceBySlug } from "@/lib/services/catalogue";
import { getServiceImage } from "@/lib/services/images";
import { formatNaira } from "@/lib/utils/currency";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const service = await getServiceBySlug(slug);
  if (!service) return { title: "Service Not Found" };

  return {
    title: service.name,
    description: service.short_description,
    openGraph: {
      title: service.name,
      description: service.short_description,
    },
  };
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [service, session] = await Promise.all([
    getServiceBySlug(slug),
    getCurrentSessionUser(),
  ]);

  if (!service) {
    notFound();
  }

  const pricing = resolveServicePriceKobo({
    service,
    role: session?.profile.role,
  });
  const imgSrc = getServiceImage(service);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <Link
        href="/services"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Services
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card className="overflow-hidden">
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-muted">
              <Image
                src={imgSrc}
                alt={service.name}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 66vw"
                unoptimized={imgSrc.endsWith(".svg")}
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent" />
              <div className="absolute bottom-4 left-5 right-5 flex items-center gap-2 flex-wrap">
                {service.category && (
                  <span className="rounded-full bg-white/85 dark:bg-black/65 backdrop-blur-md px-3 py-1 text-xs font-semibold">
                    {service.category.name}
                  </span>
                )}
                <Badge
                  variant={
                    service.fulfilment_type === "automatic" ? "success" : "accent"
                  }
                  className="backdrop-blur-md"
                >
                  {service.fulfilment_type === "automatic" ? (
                    <span className="inline-flex items-center gap-1">
                      <Zap className="h-3 w-3" /> Instant VTU Delivery
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1">
                      <UserCheck className="h-3 w-3" /> Staff Assisted
                    </span>
                  )}
                </Badge>
                <Badge
                  variant={service.is_available ? "secondary" : "destructive"}
                >
                  {service.is_available ? "Available" : "Temporarily Unavailable"}
                </Badge>
              </div>
            </div>

            <CardHeader>
              <CardTitle className="text-2xl sm:text-3xl">
                {service.name}
              </CardTitle>
              <CardDescription className="text-base pt-1">
                {service.short_description}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <p className="text-sm sm:text-base text-foreground/90 leading-relaxed">
                {service.description}
              </p>

              <div className="flex items-center gap-4 rounded-xl bg-muted/60 p-4 text-sm">
                <Clock className="h-5 w-5 text-primary shrink-0" />
                <div>
                  <div className="font-semibold">Estimated Completion Time</div>
                  <div className="text-muted-foreground">
                    {service.estimated_time}
                  </div>
                </div>
              </div>

              {service.form_schema.length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-semibold text-sm">Information Required</h3>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {service.form_schema.map((field) => (
                      <li
                        key={field.name}
                        className="flex items-center gap-2 text-sm text-muted-foreground rounded-xl border border-border bg-white/50 dark:bg-black/20 px-3 py-2.5"
                      >
                        <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                        <span>
                          {field.label}
                          {field.required ? " *" : " (Optional)"}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {service.required_documents.length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-semibold text-sm">Documents to Upload</h3>
                  <ul className="space-y-2">
                    {service.required_documents.map((doc) => (
                      <li
                        key={doc.key}
                        className="flex items-center gap-2 text-sm text-muted-foreground rounded-xl border border-border bg-white/50 dark:bg-black/20 px-3 py-2.5"
                      >
                        <FileUp className="h-4 w-4 text-accent shrink-0" />
                        <span>
                          {doc.label}
                          {doc.required ? " (Required)" : " (Optional)"}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="sticky top-24">
            <CardHeader>
              <CardDescription>Service Fee</CardDescription>
              <CardTitle className="text-3xl font-extrabold text-primary">
                {formatNaira(pricing.unitPriceKobo)}
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                {pricing.appliedTierLabel} • Agent price:{" "}
                {formatNaira(pricing.agentPriceKobo)}
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              {session ? (
                <>
                  <div className="rounded-xl bg-secondary/70 p-3 flex items-center justify-between text-sm">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Wallet className="h-4 w-4 text-primary" /> Your Wallet
                    </span>
                    <span className="font-bold">
                      {formatNaira(session.walletBalanceKobo)}
                    </span>
                  </div>
                  <Button
                    className="w-full"
                    size="lg"
                    disabled={!service.is_available}
                    asChild
                  >
                    <Link href={`/dashboard/orders/new?service=${service.slug}`}>
                      {service.is_available
                        ? "Proceed to Order Form"
                        : "Currently Unavailable"}
                    </Link>
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    className="w-full"
                    size="lg"
                    disabled={!service.is_available}
                    asChild
                  >
                    <Link
                      href={`/login?next=${encodeURIComponent(`/dashboard/orders/new?service=${service.slug}`)}`}
                    >
                      Sign In to Order
                    </Link>
                  </Button>
                  <Button variant="outline" className="w-full" asChild>
                    <Link href="/register">Create Free Wallet</Link>
                  </Button>
                </>
              )}
              <p className="text-xs text-muted-foreground text-center">
                Protected by automatic wallet refund if an order cannot be
                fulfilled.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
