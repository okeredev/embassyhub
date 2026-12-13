import { describe, expect, it } from "vitest";
import { resolveServicePriceKobo } from "@/lib/pricing";

const baseService = {
  customer_price_kobo: 380000, // ₦3,800
  agent_price_kobo: 360000,    // ₦3,600
  cost_price_kobo: 345000,     // ₦3,450
};

describe("resolveServicePriceKobo", () => {
  it("returns standard customer price for customers and guests", () => {
    const guest = resolveServicePriceKobo({ service: baseService, role: null });
    expect(guest.unitPriceKobo).toBe(380000);
    expect(guest.isDiscounted).toBe(false);

    const cust = resolveServicePriceKobo({
      service: baseService,
      role: "customer",
    });
    expect(cust.unitPriceKobo).toBe(380000);
  });

  it("returns agent price for standard agents", () => {
    const res = resolveServicePriceKobo({
      service: baseService,
      role: "agent",
    });
    expect(res.unitPriceKobo).toBe(360000);
    expect(res.isDiscounted).toBe(true);
  });

  it("applies percentage_off_agent tier discounts accurately", () => {
    const res = resolveServicePriceKobo({
      service: baseService,
      role: "agent",
      agentTier: {
        discount_type: "percentage_off_agent",
        discount_value: 5,
      },
    });
    expect(res.unitPriceKobo).toBe(342000); // 360000 * 0.95
    expect(res.isDiscounted).toBe(true);
  });

  it("applies percentage_off_customer tier discounts accurately", () => {
    const res = resolveServicePriceKobo({
      service: baseService,
      role: "agent",
      agentTier: {
        discount_type: "percentage_off_customer",
        discount_value: 10,
      },
    });
    expect(res.unitPriceKobo).toBe(342000); // 380000 * 0.90
  });

  it("applies API client price tiers (customer, agent, custom)", () => {
    expect(
      resolveServicePriceKobo({
        service: baseService,
        apiPriceTier: "customer",
      }).unitPriceKobo
    ).toBe(380000);

    expect(
      resolveServicePriceKobo({
        service: baseService,
        apiPriceTier: "agent",
      }).unitPriceKobo
    ).toBe(360000);

    expect(
      resolveServicePriceKobo({
        service: baseService,
        apiPriceTier: "custom",
        apiCustomDiscountPercent: 5,
      }).unitPriceKobo
    ).toBe(342000);
  });

  it("clamps excessive discount percentages safely", () => {
    const res = resolveServicePriceKobo({
      service: baseService,
      apiPriceTier: "custom",
      apiCustomDiscountPercent: 95, // clamped to max 50%
    });
    expect(res.unitPriceKobo).toBe(180000);
  });
});
