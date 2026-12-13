import type { NextRequest } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { checkRateLimit, type RateLimitResult } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/utils/ip";
import { hashApiKey } from "./keys";
import { apiError, type ApiV1ErrorCode } from "./response";
import type { ApiEnvironment } from "@/types";

export type ApiScope =
  | "services:read"
  | "orders:write"
  | "wallet:read"
  | "webhooks:manage";

export interface AuthenticatedApiContext {
  apiClientId: string;
  apiKeyId: string;
  userId: string;
  environment: ApiEnvironment;
  businessName: string;
  priceTier: "customer" | "agent" | "custom";
  customDiscountPercent: number | null;
  rateLimit: RateLimitResult;
  scopes: string[];
  ipAddress: string;
  userAgent: string;
}

export type ApiAuthResult =
  | { ok: true; ctx: AuthenticatedApiContext }
  | { ok: false; response: Response };

export async function authenticateApiV1Request(
  request: NextRequest,
  requiredScope?: ApiScope
): Promise<ApiAuthResult> {
  const ip = getClientIp(request);
  const userAgent = request.headers.get("user-agent") || "";
  const authHeader = request.headers.get("authorization") || "";

  if (!authHeader.startsWith("Bearer ")) {
    return {
      ok: false,
      response: apiError(
        "UNAUTHORIZED",
        "Missing or malformed Authorization: Bearer <api_key> header",
        401
      ),
    };
  }

  const rawKey = authHeader.slice(7).trim();
  if (!rawKey) {
    return {
      ok: false,
      response: apiError("UNAUTHORIZED", "API key is empty", 401),
    };
  }

  const keyHash = hashApiKey(rawKey);
  const admin = createAdminSupabaseClient();

  const { data: keyRow } = await admin
    .from("api_keys")
    .select(
      "id, api_client_id, environment, scopes, ip_whitelist, is_active, revoked_at, api_clients(id, user_id, business_name, status, price_tier, custom_discount_percent, rate_limit_per_minute, profiles!api_clients_user_id_fkey(is_suspended))"
    )
    .eq("key_hash", keyHash)
    .maybeSingle();

  if (!keyRow || !keyRow.is_active || keyRow.revoked_at) {
    return {
      ok: false,
      response: apiError("UNAUTHORIZED", "Invalid or revoked API key", 401),
    };
  }

  const client = keyRow.api_clients as unknown as {
    id: string;
    user_id: string;
    business_name: string;
    status: string;
    price_tier: "customer" | "agent" | "custom";
    custom_discount_percent: number | null;
    rate_limit_per_minute: number;
    profiles?: { is_suspended?: boolean } | null;
  } | null;

  if (!client || client.status !== "approved" || client.profiles?.is_suspended) {
    return {
      ok: false,
      response: apiError(
        "FORBIDDEN",
        "API client account is not active or has been suspended",
        403
      ),
    };
  }

  if (
    Array.isArray(keyRow.ip_whitelist) &&
    keyRow.ip_whitelist.length > 0 &&
    !keyRow.ip_whitelist.includes(ip)
  ) {
    return {
      ok: false,
      response: apiError(
        "FORBIDDEN",
        `IP address ${ip} is not in this key's IP whitelist`,
        403
      ),
    };
  }

  if (requiredScope && !keyRow.scopes.includes(requiredScope)) {
    return {
      ok: false,
      response: apiError(
        "FORBIDDEN",
        `API key lacks required scope: ${requiredScope}`,
        403
      ),
    };
  }

  const rl = await checkRateLimit(
    `api_v1:${keyRow.id}`,
    client.rate_limit_per_minute || 60,
    60
  );

  if (!rl.allowed) {
    await logApiV1Request({
      apiClientId: client.id,
      apiKeyId: keyRow.id,
      environment: keyRow.environment,
      method: request.method,
      path: request.nextUrl.pathname,
      statusCode: 429,
      latencyMs: 1,
      ipAddress: ip,
      userAgent,
      errorCode: "RATE_LIMITED",
    });

    return {
      ok: false,
      response: apiError(
        "RATE_LIMITED",
        "Rate limit exceeded. Retry after window resets.",
        429,
        { rateLimit: rl }
      ),
    };
  }

  // Update last_used_at asynchronously (best-effort)
  void admin
    .from("api_keys")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", keyRow.id);

  return {
    ok: true,
    ctx: {
      apiClientId: client.id,
      apiKeyId: keyRow.id,
      userId: client.user_id,
      environment: keyRow.environment,
      businessName: client.business_name,
      priceTier: client.price_tier,
      customDiscountPercent: client.custom_discount_percent,
      rateLimit: rl,
      scopes: keyRow.scopes,
      ipAddress: ip,
      userAgent,
    },
  };
}

export async function logApiV1Request(params: {
  apiClientId: string | null;
  apiKeyId: string | null;
  environment: ApiEnvironment | null;
  method: string;
  path: string;
  statusCode: number;
  latencyMs: number;
  ipAddress: string;
  userAgent: string;
  errorCode?: ApiV1ErrorCode | null;
}) {
  try {
    const admin = createAdminSupabaseClient();
    await admin.from("api_request_logs").insert({
      api_client_id: params.apiClientId,
      api_key_id: params.apiKeyId,
      environment: params.environment,
      method: params.method,
      path: params.path,
      status_code: params.statusCode,
      latency_ms: Math.max(0, Math.round(params.latencyMs)),
      ip_address: params.ipAddress,
      user_agent: params.userAgent.slice(0, 240),
      error_code: params.errorCode ?? null,
    });
  } catch {
    // Non-blocking audit log
  }
}
