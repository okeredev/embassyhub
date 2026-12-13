import { NextRequest } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { authenticateApiV1Request, logApiV1Request } from "@/lib/api-v1/auth";
import { apiError, apiSuccess } from "@/lib/api-v1/response";

export async function GET(request: NextRequest) {
  const start = Date.now();
  const auth = await authenticateApiV1Request(request, "wallet:read");
  if (!auth.ok) return auth.response;

  const { ctx } = auth;
  const admin = createAdminSupabaseClient();

  const { data: wallet, error } = await admin
    .from("wallets")
    .select("balance_kobo, updated_at")
    .eq("user_id", ctx.userId)
    .single();

  if (error || !wallet) {
    await logApiV1Request({
      apiClientId: ctx.apiClientId,
      apiKeyId: ctx.apiKeyId,
      environment: ctx.environment,
      method: "GET",
      path: "/api/v1/balance",
      statusCode: 404,
      latencyMs: Date.now() - start,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
      errorCode: "NOT_FOUND",
    });
    return apiError("NOT_FOUND", "Wallet not found", 404, {
      rateLimit: ctx.rateLimit,
    });
  }

  await logApiV1Request({
    apiClientId: ctx.apiClientId,
    apiKeyId: ctx.apiKeyId,
    environment: ctx.environment,
    method: "GET",
    path: "/api/v1/balance",
    statusCode: 200,
    latencyMs: Date.now() - start,
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
  });

  return apiSuccess(
    {
      environment: ctx.environment,
      currency: "NGN",
      balance_kobo: wallet.balance_kobo,
      balance_ngn: wallet.balance_kobo / 100,
      updated_at: wallet.updated_at,
    },
    { rateLimit: ctx.rateLimit }
  );
}
