import crypto from "crypto";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  registerWebhookDispatchHook,
  type WebhookEventDispatchInput,
} from "./webhooks-hook";
import type { Json } from "@/lib/supabase/database.types";

// Exponential backoff intervals in seconds across 5 attempts (~24 hours total)
const RETRY_DELAYS_SECONDS = [300, 1800, 7200, 28800, 48600];

export function signWebhookPayload(
  secret: string,
  timestamp: string,
  rawBody: string
): string {
  const signedPayload = `${timestamp}.${rawBody}`;
  const hmac = crypto
    .createHmac("sha256", secret)
    .update(signedPayload)
    .digest("hex");
  return `t=${timestamp},v1=${hmac}`;
}

export function verifyWebhookSignature(
  secret: string,
  signatureHeader: string,
  timestampHeader: string,
  rawBody: string,
  toleranceSeconds = 300
): boolean {
  const tsNum = Number(timestampHeader);
  if (!Number.isFinite(tsNum)) return false;
  if (Math.abs(Math.floor(Date.now() / 1000) - tsNum) > toleranceSeconds) {
    return false;
  }
  const parts = Object.fromEntries(
    signatureHeader.split(",").map((p) => {
      const [k, v] = p.split("=");
      return [k?.trim(), v?.trim()];
    })
  );
  if (!parts.v1) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${timestampHeader}.${rawBody}`)
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(parts.v1, "utf8");
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

async function deliverSingleWebhook(deliveryId: string) {
  const admin = createAdminSupabaseClient();
  const { data: delivery } = await admin
    .from("webhook_deliveries")
    .select("*, webhook_endpoints(url, signing_secret, is_active)")
    .eq("id", deliveryId)
    .single();

  if (!delivery) return null;
  const endpoint = delivery.webhook_endpoints as unknown as {
    url: string;
    signing_secret: string;
    is_active: boolean;
  } | null;

  if (!endpoint || !endpoint.is_active) {
    await admin
      .from("webhook_deliveries")
      .update({ status: "failed", response_body: "Endpoint inactive or missing" })
      .eq("id", delivery.id);
    return null;
  }

  const timestamp = String(Math.floor(Date.now() / 1000));
  const rawBody = JSON.stringify({
    id: delivery.id,
    event: delivery.event_type,
    created_at: delivery.created_at,
    data: delivery.payload,
  });
  const signature = signWebhookPayload(
    endpoint.signing_secret,
    timestamp,
    rawBody
  );

  const nextAttempt = delivery.attempt_count + 1;
  let responseStatus = 0;
  let responseBody = "";
  let succeeded = false;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(endpoint.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Signature": signature,
        "X-Timestamp": timestamp,
        "X-Webhook-Event": delivery.event_type,
        "X-Webhook-Delivery": delivery.id,
      },
      body: rawBody,
      signal: controller.signal,
    });
    clearTimeout(timeout);
    responseStatus = res.status;
    responseBody = (await res.text()).slice(0, 500);
    succeeded = res.ok;
  } catch (err) {
    responseBody = err instanceof Error ? err.message : "Delivery timeout/error";
  }

  if (succeeded) {
    const { data: updated } = await admin
      .from("webhook_deliveries")
      .update({
        attempt_count: nextAttempt,
        status: "delivered",
        response_status: responseStatus,
        response_body: responseBody,
        last_attempted_at: new Date().toISOString(),
        delivered_at: new Date().toISOString(),
        next_retry_at: null,
      })
      .eq("id", delivery.id)
      .select("*")
      .single();
    return updated;
  }

  const exhausted = nextAttempt >= delivery.max_attempts;
  const delaySec =
    RETRY_DELAYS_SECONDS[Math.min(nextAttempt - 1, RETRY_DELAYS_SECONDS.length - 1)];
  const nextRetryAt = exhausted
    ? null
    : new Date(Date.now() + delaySec * 1000).toISOString();

  const { data: updated } = await admin
    .from("webhook_deliveries")
    .update({
      attempt_count: nextAttempt,
      status: exhausted ? "failed" : "retrying",
      response_status: responseStatus || null,
      response_body: responseBody,
      last_attempted_at: new Date().toISOString(),
      next_retry_at: nextRetryAt,
    })
    .eq("id", delivery.id)
    .select("*")
    .single();
  return updated;
}

export async function dispatchWebhookForClient(
  input: WebhookEventDispatchInput
) {
  if (!input.apiClientId) return;
  const admin = createAdminSupabaseClient();

  const { data: endpoints } = await admin
    .from("webhook_endpoints")
    .select("id, events")
    .eq("api_client_id", input.apiClientId)
    .eq("is_active", true);

  if (!endpoints?.length) return;

  for (const ep of endpoints) {
    if (!ep.events.includes(input.eventType)) continue;
    const { data: created } = await admin
      .from("webhook_deliveries")
      .insert({
        webhook_endpoint_id: ep.id,
        api_client_id: input.apiClientId,
        order_id: input.orderId ?? null,
        event_type: input.eventType,
        payload: input.payload as Json,
        status: "pending",
        max_attempts: 5,
      })
      .select("id")
      .single();

    if (created) {
      await deliverSingleWebhook(created.id);
    }
  }
}

export async function replayWebhookDelivery(
  deliveryId: string,
  apiClientId: string
) {
  const admin = createAdminSupabaseClient();
  const { data: delivery } = await admin
    .from("webhook_deliveries")
    .select("id, api_client_id")
    .eq("id", deliveryId)
    .eq("api_client_id", apiClientId)
    .single();

  if (!delivery) {
    throw new Error("Webhook delivery not found");
  }

  return deliverSingleWebhook(delivery.id);
}

export async function processPendingWebhookRetries(limit = 25) {
  const admin = createAdminSupabaseClient();
  const nowIso = new Date().toISOString();
  const { data: due } = await admin
    .from("webhook_deliveries")
    .select("id")
    .in("status", ["pending", "retrying"])
    .lte("next_retry_at", nowIso)
    .limit(limit);

  let processed = 0;
  for (const row of due || []) {
    await deliverSingleWebhook(row.id);
    processed += 1;
  }
  return processed;
}

registerWebhookDispatchHook(dispatchWebhookForClient);
