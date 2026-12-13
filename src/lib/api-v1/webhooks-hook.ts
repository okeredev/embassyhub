import type { OrderStatus } from "@/types";

export interface WebhookEventDispatchInput {
  apiClientId: string | null;
  orderId?: string | null;
  eventType:
    | "order.processing"
    | "order.completed"
    | "order.failed"
    | "order.refunded"
    | "wallet.credited"
    | "wallet.debited";
  payload: Record<string, unknown>;
}

type HookHandler = (input: WebhookEventDispatchInput) => Promise<void>;

let registeredHook: HookHandler | null = null;

export function registerWebhookDispatchHook(handler: HookHandler) {
  registeredHook = handler;
}

export async function emitWebhookEvent(input: WebhookEventDispatchInput) {
  if (!input.apiClientId) return;
  try {
    if (!registeredHook) {
      await import("./webhooks");
    }
    if (registeredHook) {
      await registeredHook(input);
    }
  } catch (err) {
    console.error("[WebhookHook] Dispatch failed:", err);
  }
}

export function statusToWebhookEvent(
  status: OrderStatus
): WebhookEventDispatchInput["eventType"] | null {
  switch (status) {
    case "processing":
      return "order.processing";
    case "completed":
      return "order.completed";
    case "failed":
      return "order.failed";
    case "refunded":
      return "order.refunded";
    default:
      return null;
  }
}
