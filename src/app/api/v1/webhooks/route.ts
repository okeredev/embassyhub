import crypto from "crypto";
import { NextRequest } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { authenticateApiV1Request, logApiV1Request } from "@/lib/api-v1/auth";
import { apiError, apiSuccess } from "@/lib/api-v1/response";

const createWebhookSchema = z.object({
  url: z.string().url("Valid HTTPS/HTTP webhook URL is required"),
  events: z
    .array(
      z.enum([
        "order.processing",
        "order.completed",
        "order.failed",
        "order.refunded",
        "wallet.credited",
        "wallet.debited",
      ])
    )
    .min(1)
    .optional(),
});

export async function GET(request: NextRequest) {
  const start = Date.now();
  const auth = await authenticateApiV1Request(request, "webhooks:manage");
  if (!auth.ok) return auth.response;

  const { ctx } = auth;
  const admin = createAdminSupabaseClient();
  const { data: endpoints } = await admin
    .from("webhook_endpoints")
    .select("id, url, events, is_active, created_at, updated_at")
    .eq("api_client_id", ctx.apiClientId)
    .order("created_at", { ascending: false });

  await logApiV1Request({
    apiClientId: ctx.apiClientId,
    apiKeyId: ctx.apiKeyId,
    environment: ctx.environment,
    method: "GET",
    path: "/api/v1/webhooks",
    statusCode: 200,
    latencyMs: Date.now() - start,
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
  });

  return apiSuccess({ webhooks: endpoints || [] }, { rateLimit: ctx.rateLimit });
}

export async function POST(request: NextRequest) {
  const start = Date.now();
  const auth = await authenticateApiV1Request(request, "webhooks:manage");
  if (!auth.ok) return auth.response;

  const { ctx } = auth;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("INVALID_FIELDS", "Invalid JSON body", 400, {
      rateLimit: ctx.rateLimit,
    });
  }

  const parsed = createWebhookSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      "INVALID_FIELDS",
      parsed.error.issues[0]?.message || "Invalid webhook payload",
      400,
      { rateLimit: ctx.rateLimit }
    );
  }

  const signingSecret = `whsec_${crypto.randomBytes(24).toString("hex")}`;
  const admin = createAdminSupabaseClient();

  const { data, error } = await admin
    .from("webhook_endpoints")
    .insert({
      api_client_id: ctx.apiClientId,
      url: parsed.data.url,
      signing_secret: signingSecret,
      events: parsed.data.events || [
        "order.processing",
        "order.completed",
        "order.failed",
        "order.refunded",
        "wallet.credited",
        "wallet.debited",
      ],
      is_active: true,
    })
    .select("id, url, events, is_active, created_at")
    .single();

  if (error || !data) {
    return apiError("INTERNAL_ERROR", error?.message || "Webhook error", 500, {
      rateLimit: ctx.rateLimit,
    });
  }

  await logApiV1Request({
    apiClientId: ctx.apiClientId,
    apiKeyId: ctx.apiKeyId,
    environment: ctx.environment,
    method: "POST",
    path: "/api/v1/webhooks",
    statusCode: 201,
    latencyMs: Date.now() - start,
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
  });

  return apiSuccess(
    {
      webhook: data,
      signing_secret: signingSecret,
      note: "Store signing_secret securely; it will not be displayed again.",
    },
    { status: 201, rateLimit: ctx.rateLimit }
  );
}
