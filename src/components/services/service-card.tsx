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
    <Card className="group flex flex-col justify-between overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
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
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1 rounded-full bg-white/80 dark:bg-black/65 backdrop-blur-md px-2.5 py-1 text-[11px] font-semibold text-foreground border border-white/50 shadow-xs">
            {service.fulfilment_type === "automatic" ? (
              <>
                <Zap className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                Instant VTU
              </>
            ) : (
              <>
                <UserCheck className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                Staff Assisted
              </>
            )}
          </span>
          <Badge
            variant={service.is_available ? "success" : "destructive"}
            className="backdrop-blur-md shadow-xs"
          >
            {service.is_available ? "Available" : "Unavailable"}
          </Badge>
        </div>

        {service.category && (
          <div className="absolute bottom-2.5 left-3">
            <span className="inline-block rounded-full bg-black/45 backdrop-blur-md px-2.5 py-0.5 text-[11px] font-medium text-white border border-white/20">
              {service.category.name}
            </span>
          </div>
        )}
      </Link>

      <CardHeader className="pb-2 pt-4">
        <CardTitle className="text-base sm:text-lg leading-snug">
          <Link href={`/services/${service.slug}`} className="hover:text-primary transition-colors">
            {service.name}
          </Link>
        </CardTitle>
      </CardHeader>

      <CardContent className="pb-4 space-y-2.5">
        <p className="text-sm text-muted-foreground line-clamp-2">
          {service.short_description}
        </p>
        <div className="flex items-center text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-primary" /> {service.estimated_time}
          </span>
        </div>
      </CardContent>

      <CardFooter className="border-t border-border/70 pt-3.5 flex items-center justify-between gap-3 bg-white/40 dark:bg-black/15">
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
