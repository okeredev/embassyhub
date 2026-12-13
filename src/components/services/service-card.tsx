import Link from "next/link";
import { ArrowRight, Clock, Zap, UserCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { formatNaira } from "@/lib/utils/currency";
import { resolveServicePriceKobo } from "@/lib/pricing";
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

  return (
    <Card className="flex flex-col justify-between transition-shadow hover:shadow-md">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2 flex-wrap mb-2">
          <Badge variant={service.fulfilment_type === "automatic" ? "success" : "accent"}>
            {service.fulfilment_type === "automatic" ? (
              <span className="inline-flex items-center gap-1">
                <Zap className="h-3 w-3" /> Instant
              </span>
            ) : (
              <span className="inline-flex items-center gap-1">
                <UserCheck className="h-3 w-3" /> Staff Assisted
              </span>
            )}
          </Badge>
          <Badge variant={service.is_available ? "secondary" : "destructive"}>
            {service.is_available ? "Available" : "Unavailable"}
          </Badge>
        </div>

        <CardTitle className="text-base sm:text-lg leading-snug">
          <Link href={`/services/${service.slug}`} className="hover:text-primary">
            {service.name}
          </Link>
        </CardTitle>
        {service.category && (
          <p className="text-xs font-medium text-primary">{service.category.name}</p>
        )}
      </CardHeader>

      <CardContent className="pb-4 space-y-3">
        <p className="text-sm text-muted-foreground line-clamp-2">
          {service.short_description}
        </p>
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" /> {service.estimated_time}
          </span>
        </div>
      </CardContent>

      <CardFooter className="border-t border-border pt-4 flex items-center justify-between gap-3">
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
