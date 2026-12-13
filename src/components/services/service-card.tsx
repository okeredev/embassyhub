import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Clock, UserCheck, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatNaira } from "@/lib/utils/currency";
import { resolveServicePriceKobo } from "@/lib/pricing";
import { getServiceImage } from "@/lib/services/images";
import type { AgentTierRecord, ServiceRecord, UserRole } from "@/types";

export function ServiceCard({
  service,
  role,
  agentTier,
}: {
  service: ServiceRecord;
  role?: UserRole | null;
  agentTier?: AgentTierRecord | null;
}) {
  const pricing = resolveServicePriceKobo({ service, role, agentTier });
  const imgSrc = getServiceImage(service);

  return (
    <Card className="group flex flex-col justify-between overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl">
      <Link
        href={`/services/${service.slug}`}
        className="relative aspect-[16/10] w-full overflow-hidden bg-muted block"
      >
        <Image
          src={imgSrc}
          alt={service.name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          unoptimized={imgSrc.endsWith(".svg")}
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <div className="pointer-events-none absolute inset-0 mirror-reflection" />
      </Link>

      <CardHeader className="pb-2 pt-4 space-y-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1 rounded-full bg-secondary/90 px-2.5 py-0.5 text-[11px] font-semibold text-secondary-foreground">
            {service.fulfilment_type === "automatic" ? (
              <>
                <Zap className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                Instant VTU
              </>
            ) : (
              <>
                <UserCheck className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                Staff / API
              </>
            )}
          </span>
          <Badge variant={service.is_available ? "success" : "destructive"}>
            {service.is_available ? "Available" : "Unavailable"}
          </Badge>
        </div>

        <CardTitle className="text-base sm:text-lg leading-snug">
          <Link
            href={`/services/${service.slug}`}
            className="hover:text-primary transition-colors"
          >
            {service.name}
          </Link>
        </CardTitle>
        {service.category && (
          <p className="text-xs font-medium text-primary">
            {service.category.name}
          </p>
        )}
      </CardHeader>

      <CardContent className="pb-4 space-y-2">
        <p className="text-sm text-muted-foreground line-clamp-2">
          {service.short_description}
        </p>
        <div className="flex items-center text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-primary" /> {service.estimated_time}
          </span>
        </div>
      </CardContent>

      <CardFooter className="border-t border-border/70 pt-3.5 flex items-center justify-between gap-3 bg-white/45 dark:bg-black/20">
        <div>
          <div className="text-lg font-bold text-foreground">
            {formatNaira(pricing.unitPriceKobo)}
          </div>
          {pricing.isDiscounted ? (
            <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
              {pricing.appliedTierLabel} (was {formatNaira(pricing.customerPriceKobo)})
            </div>
          ) : (
            <div className="text-[11px] text-muted-foreground">
              Agent: {formatNaira(pricing.agentPriceKobo)}
            </div>
          )}
        </div>

        <Button
          size="sm"
          asChild
          disabled={!service.is_available}
          variant={service.is_available ? "default" : "outline"}
        >
          <Link href={`/services/${service.slug}`}>
            {service.is_available ? "Order" : "Details"}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
