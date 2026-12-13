import { NextRequest } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { authenticateApiV1Request, logApiV1Request } from "@/lib/api-v1/auth";
import { apiSuccess } from "@/lib/api-v1/response";

export async function GET(request: NextRequest) {
  const start = Date.now();
  const auth = await authenticateApiV1Request(request, "wallet:read");
  if (!auth.ok) return auth.response;

  const { ctx } = auth;
  const admin = createAdminSupabaseClient();

  const page = Math.max(1, Number(request.nextUrl.searchParams.get("page") || 1));
  const limit = Math.min(
    100,
    Math.max(1, Number(request.nextUrl.searchParams.get("limit") || 25))
  );
  const fromIdx = (page - 1) * limit;

  const { data: transactions, count } = await admin
    .from("wallet_transactions")
    .select(
      "id, type, category, amount_kobo, balance_before_kobo, balance_after_kobo, reference, order_id, description, created_at",
      { count: "exact" }
    )
    .eq("user_id", ctx.userId)
    .order("created_at", { ascending: false })
    .range(fromIdx, fromIdx + limit - 1);

  await logApiV1Request({
    apiClientId: ctx.apiClientId,
    apiKeyId: ctx.apiKeyId,
    environment: ctx.environment,
    method: "GET",
    path: "/api/v1/transactions",
    statusCode: 200,
    latencyMs: Date.now() - start,
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
  });

  return apiSuccess(
    {
      transactions: transactions || [],
      pagination: {
        page,
        limit,
        total: count ?? 0,
      },
    },
    { rateLimit: ctx.rateLimit }
  );
}
