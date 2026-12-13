import type { AgentTierRecord, ServiceRecord, UserRole } from "@/types";

export interface PriceResolutionInput {
  service: Pick<
    ServiceRecord,
    "customer_price_kobo" | "agent_price_kobo" | "cost_price_kobo"
  >;
  role?: UserRole | null;
  agentTier?: Pick<AgentTierRecord, "discount_type" | "discount_value"> | null;
  apiPriceTier?: "customer" | "agent" | "custom" | null;
  apiCustomDiscountPercent?: number | null;
}

export interface ResolvedPrice {
  unitPriceKobo: number;
  customerPriceKobo: number;
  agentPriceKobo: number;
  isDiscounted: boolean;
  appliedTierLabel: string;
}

/**
 * Computes the exact server-side unit price in kobo.
 * Never trust client-supplied prices; always recompute from DB service + user/API tier.
 */
export function resolveServicePriceKobo(
  input: PriceResolutionInput
): ResolvedPrice {
  const { service, role, agentTier, apiPriceTier, apiCustomDiscountPercent } =
    input;
  const customerPrice = Math.max(0, Math.round(service.customer_price_kobo));
  const agentPrice = Math.max(0, Math.round(service.agent_price_kobo));

  // 1. API client override (used for /api/v1/* callers)
  if (apiPriceTier) {
    if (apiPriceTier === "customer") {
      return {
        unitPriceKobo: customerPrice,
        customerPriceKobo: customerPrice,
        agentPriceKobo: agentPrice,
        isDiscounted: false,
        appliedTierLabel: "API Customer Tier",
      };
    }

    if (apiPriceTier === "custom" && typeof apiCustomDiscountPercent === "number") {
      const pct = Math.min(50, Math.max(0, apiCustomDiscountPercent));
      const discounted = Math.max(
        0,
        Math.round(agentPrice * (1 - pct / 100))
      );
      return {
        unitPriceKobo: discounted,
        customerPriceKobo: customerPrice,
        agentPriceKobo: agentPrice,
        isDiscounted: discounted < customerPrice,
        appliedTierLabel: `API Custom (${pct}% off agent)`,
      };
    }

    return {
      unitPriceKobo: agentPrice,
      customerPriceKobo: customerPrice,
      agentPriceKobo: agentPrice,
      isDiscounted: agentPrice < customerPrice,
      appliedTierLabel: "API Agent Tier",
    };
  }

  // 2. Agent / Staff / Admin web pricing
  if (role === "agent") {
    if (agentTier) {
      if (agentTier.discount_type === "percentage_off_agent") {
        const pct = Math.min(50, Math.max(0, Number(agentTier.discount_value)));
        const discounted = Math.round(agentPrice * (1 - pct / 100));
        return {
          unitPriceKobo: discounted,
          customerPriceKobo: customerPrice,
          agentPriceKobo: agentPrice,
          isDiscounted: discounted < customerPrice,
          appliedTierLabel: `Agent (${pct}% tier discount)`,
        };
      }
      if (agentTier.discount_type === "percentage_off_customer") {
        const pct = Math.min(50, Math.max(0, Number(agentTier.discount_value)));
        const discounted = Math.round(customerPrice * (1 - pct / 100));
        return {
          unitPriceKobo: discounted,
          customerPriceKobo: customerPrice,
          agentPriceKobo: agentPrice,
          isDiscounted: discounted < customerPrice,
          appliedTierLabel: `Agent (${pct}% off retail)`,
        };
      }
    }

    return {
      unitPriceKobo: agentPrice,
      customerPriceKobo: customerPrice,
      agentPriceKobo: agentPrice,
      isDiscounted: agentPrice < customerPrice,
      appliedTierLabel: "Agent Price",
    };
  }

  return {
    unitPriceKobo: customerPrice,
    customerPriceKobo: customerPrice,
    agentPriceKobo: agentPrice,
    isDiscounted: false,
    appliedTierLabel: "Standard Price",
  };
}
