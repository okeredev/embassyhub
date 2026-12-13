import crypto from "crypto";
import type { PaystackConfigSetting } from "@/types";

export const DEFAULT_PAYSTACK_CONFIG: PaystackConfigSetting = {
  fee_pass_through: true,
  fee_percent: 1.5,
  flat_fee_kobo: 10000,
  flat_threshold_kobo: 250000,
  fee_cap_kobo: 200000,
  min_funding_kobo: 50000,
  max_funding_kobo: 50000000,
};

export function calculatePaystackFeeKobo(
  amountKobo: number,
  config: PaystackConfigSetting = DEFAULT_PAYSTACK_CONFIG
): number {
  if (!config.fee_pass_through || amountKobo <= 0) return 0;
  const rate = config.fee_percent / 100;
  if (rate <= 0 || rate >= 1) return 0;
  const flat = amountKobo >= config.flat_threshold_kobo ? config.flat_fee_kobo : 0;
  const grossFee = Math.ceil((amountKobo + flat) / (1 - rate) - amountKobo);
  return Math.min(config.fee_cap_kobo, Math.max(0, grossFee));
}

export function verifyPaystackWebhookSignature(
  rawBody: string,
  signature: string | null,
  secretKey: string
): boolean {
  if (!signature || !secretKey) return false;
  const expected = crypto
    .createHmac("sha512", secretKey)
    .update(rawBody)
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "utf8");
  const providedBuf = Buffer.from(signature.trim().toLowerCase(), "utf8");
  if (expectedBuf.length !== providedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

export interface PaystackInitializeResponse {
  authorization_url: string;
  access_code: string;
  reference: string;
}

export async function initializePaystackTransaction(params: {
  email: string;
  amountKobo: number;
  reference: string;
  callbackUrl: string;
  metadata?: Record<string, unknown>;
}): Promise<PaystackInitializeResponse> {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    throw new Error("PAYSTACK_SECRET_KEY is not configured");
  }

  const res = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: params.email,
      amount: params.amountKobo,
      reference: params.reference,
      callback_url: params.callbackUrl,
      currency: "NGN",
      metadata: params.metadata || {},
    }),
  });

  const json = await res.json();
  if (!res.ok || !json.status || !json.data) {
    throw new Error(json.message || "Paystack initialization failed");
  }

  return json.data as PaystackInitializeResponse;
}

export interface PaystackVerifyData {
  id: number;
  status: string;
  reference: string;
  amount: number;
  currency: string;
  paid_at?: string;
  channel?: string;
  customer?: { email?: string };
}

export async function verifyPaystackTransaction(
  reference: string
): Promise<PaystackVerifyData> {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    throw new Error("PAYSTACK_SECRET_KEY is not configured");
  }

  const res = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: {
        Authorization: `Bearer ${secretKey}`,
      },
      cache: "no-store",
    }
  );

  const json = await res.json();
  if (!res.ok || !json.status || !json.data) {
    throw new Error(json.message || "Paystack verification failed");
  }

  return json.data as PaystackVerifyData;
}
