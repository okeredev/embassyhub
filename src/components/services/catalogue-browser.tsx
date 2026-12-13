"use client";

import * as React from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ServiceCard } from "@/components/services/service-card";
import type { CategoryRecord } from "@/lib/services/fallback-catalogue";
import type { AgentTierRecord, ServiceRecord, UserRole } from "@/types";

export function CatalogueBrowser({
  categories,
  services,
  initialCategory = "",
  initialQuery = "",
  role,
  agentTier,
}: {
  categories: CategoryRecord[];
  services: ServiceRecord[];
  initialCategory?: string;
  initialQuery?: string;
  role?: UserRole | null;
  agentTier?: AgentTierRecord | null;
}) {
  const [query, setQuery] = React.useState(initialQuery);
  const [categorySlug, setCategorySlug] = React.useState(initialCategory);
  const [fulfilmentFilter, setFulfilmentFilter] = React.useState<
    "all" | "automatic" | "manual"
  >("all");

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return services.filter((svc) => {
      if (categorySlug && svc.category?.slug !== categorySlug) return false;
      if (fulfilmentFilter !== "all" && svc.fulfilment_type !== fulfilmentFilter) {
        return false;
      }
      if (!q) return true;
      return (
        svc.name.toLowerCase().includes(q) ||
        svc.short_description.toLowerCase().includes(q) ||
        svc.category?.name.toLowerCase().includes(q)
      );
    });
  }, [services, categorySlug, fulfilmentFilter, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search WAEC, JAMB, NIN, CAC, Data, Electricity..."
            className="pl-10"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {(["all", "automatic", "manual"] as const).map((type) => (
            <Button
              key={type}
              type="button"
              size="sm"
              variant={fulfilmentFilter === type ? "default" : "outline"}
              onClick={() => setFulfilmentFilter(type)}
            >
              {type === "all"
                ? "All Types"
                : type === "automatic"
                  ? "Instant Delivery"
                  : "Staff Assisted"}
            </Button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        <Button
          type="button"
          size="sm"
          variant={categorySlug === "" ? "secondary" : "ghost"}
          onClick={() => setCategorySlug("")}
        >
          All Categories ({services.length})
        </Button>
        {categories.map((cat) => (
          <Button
            key={cat.id}
            type="button"
            size="sm"
            variant={categorySlug === cat.slug ? "secondary" : "ghost"}
            onClick={() => setCategorySlug(cat.slug)}
            className="shrink-0"
          >
            {cat.name}
          </Button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center space-y-3">
          <p className="text-base font-medium">No matching services found</p>
          <p className="text-sm text-muted-foreground">
            Try clearing your search or selecting a different category.
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setQuery("");
              setCategorySlug("");
              setFulfilmentFilter("all");
            }}
          >
            Reset Filters
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((svc) => (
            <ServiceCard
              key={svc.id}
              service={svc}
              role={role}
              agentTier={agentTier}
            />
          ))}
        </div>
      )}
    </div>
  );
}
