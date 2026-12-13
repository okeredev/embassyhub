import { describe, expect, it } from "vitest";
import { signWebhookPayload, verifyWebhookSignature } from "@/lib/api-v1/webhooks";

describe("Webhook HMAC-SHA256 signing & replay guard", () => {
  it("signs and verifies webhook payloads with timestamp", () => {
    const secret = "whsec_test_999";
    const ts = String(Math.floor(Date.now() / 1000));
    const body = JSON.stringify({ event: "order.completed", data: { id: "1" } });

    const header = signWebhookPayload(secret, ts, body);
    expect(header).toContain(`t=${ts},v1=`);
    expect(verifyWebhookSignature(secret, header, ts, body)).toBe(true);
    expect(verifyWebhookSignature(secret, header, ts, `${body}!`)).toBe(false);
  });

  it("rejects stale timestamps outside replay tolerance window", () => {
    const secret = "whsec_test_999";
    const oldTs = String(Math.floor(Date.now() / 1000) - 900); // 15 mins old
    const body = "{}";
    const header = signWebhookPayload(secret, oldTs, body);

    expect(verifyWebhookSignature(secret, header, oldTs, body, 300)).toBe(false);
  });
});
