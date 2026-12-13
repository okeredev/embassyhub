import { NextRequest } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { authenticateApiV1Request, logApiV1Request } from "@/lib/api-v1/auth";
import { apiError, apiSuccess } from "@/lib/api-v1/response";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const start = Date.now();
  const auth = await authenticateApiV1Request(request, "webhooks:manage");
  if (!auth.ok) return auth.response;

  const { ctx } = auth;
  const { id } = await params;
  const admin = createAdminSupabaseClient();

  const { data: existing } = await admin
    .from("webhook_endpoints")
    .select("id")
    .eq("id", id)
    .eq("api_client_id", ctx.apiClientId)
    .maybeSingle();

  if (!existing) {
    return apiError("NOT_FOUND", "Webhook endpoint not found", 404, {
      rateLimit: ctx.rateLimit,
    });
  }

  await admin
    .from("webhook_endpoints")
    .delete()
    .eq("id", id)
    .eq("api_client_id", ctx.apiClientId);

  await logApiV1Request({
    apiClientId: ctx.apiClientId,
    apiKeyId: ctx.apiKeyId,
    environment: ctx.environment,
    method: "DELETE",
    path: `/api/v1/webhooks/${id}`,
    statusCode: 200,
    latencyMs: Date.now() - start,
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
  });

  return apiSuccess({ deleted: true, id }, { rateLimit: ctx.rateLimit });
}
