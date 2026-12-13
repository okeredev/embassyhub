import crypto from "crypto";
import { describe, expect, it } from "vitest";
import {
  calculatePaystackFeeKobo,
  DEFAULT_PAYSTACK_CONFIG,
  verifyPaystackWebhookSignature,
} from "@/lib/payments/paystack";
import { formatNaira, koboToNaira, nairaToKobo } from "@/lib/utils/currency";

describe("Currency and Kobo conversions", () => {
  it("converts Naira to integer kobo accurately", () => {
    expect(nairaToKobo(3800)).toBe(380000);
    expect(nairaToKobo(19.99)).toBe(1999);
    expect(koboToNaira(380000)).toBe(3800);
    expect(() => nairaToKobo(-5)).toThrow();
  });

  it("formats kobo as Nigerian Naira", () => {
    expect(formatNaira(380000)).toBe("₦3,800");
    expect(formatNaira(15050)).toBe("₦150.50");
    expect(formatNaira(500000, { showDecimals: true })).toBe("₦5,000.00");
  });
});

describe("Paystack fee calculation & webhook verification", () => {
  it("calculates pass-through fee without flat ₦100 below ₦2,500", () => {
    const fee = calculatePaystackFeeKobo(100000, DEFAULT_PAYSTACK_CONFIG); // ₦1,000
    expect(fee).toBeGreaterThan(1500);
    expect(fee).toBeLessThan(2000);
  });

  it("includes flat ₦100 above ₦2,500 and caps at ₦2,000", () => {
    const feeTenK = calculatePaystackFeeKobo(1000000, DEFAULT_PAYSTACK_CONFIG); // ₦10,000
    expect(feeTenK).toBeGreaterThan(25000);

    const feeMillion = calculatePaystackFeeKobo(100000000, DEFAULT_PAYSTACK_CONFIG); // ₦1,000,000
    expect(feeMillion).toBe(200000); // capped at ₦2,000
  });

  it("returns zero fee when fee_pass_through is disabled", () => {
    expect(
      calculatePaystackFeeKobo(500000, {
        ...DEFAULT_PAYSTACK_CONFIG,
        fee_pass_through: false,
      })
    ).toBe(0);
  });

  it("verifies valid Paystack HMAC-SHA512 webhook signature and rejects tampered payload", () => {
    const secret = "sk_test_secret_123456";
    const body = JSON.stringify({ event: "charge.success", data: { reference: "PS-1" } });
    const sig = crypto.createHmac("sha512", secret).update(body).digest("hex");

    expect(verifyPaystackWebhookSignature(body, sig, secret)).toBe(true);
    expect(verifyPaystackWebhookSignature(`${body} `, sig, secret)).toBe(false);
    expect(verifyPaystackWebhookSignature(body, "wrong", secret)).toBe(false);
    expect(verifyPaystackWebhookSignature(body, sig, "")).toBe(false);
  });
});
