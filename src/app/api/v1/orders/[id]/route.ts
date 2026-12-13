import { NextRequest } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { authenticateApiV1Request, logApiV1Request } from "@/lib/api-v1/auth";
import { apiError, apiSuccess } from "@/lib/api-v1/response";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const start = Date.now();
  const auth = await authenticateApiV1Request(request, "orders:write");
  if (!auth.ok) return auth.response;

  const { ctx } = auth;
  const { id } = await params;
  const admin = createAdminSupabaseClient();

  const { data: order } = await admin
    .from("orders")
    .select("*, services(name, slug)")
    .eq("id", id)
    .eq("api_client_id", ctx.apiClientId)
    .maybeSingle();

  if (!order) {
    return apiError("NOT_FOUND", "Order not found", 404, {
      rateLimit: ctx.rateLimit,
    });
  }

  const [{ data: timeline }, { data: files }] = await Promise.all([
    admin
      .from("order_status_history")
      .select("from_status, to_status, note, created_at")
      .eq("order_id", order.id)
      .order("created_at", { ascending: true }),
    admin
      .from("order_files")
      .select("id, file_kind, file_name, mime_type, storage_bucket, storage_path, created_at")
      .eq("order_id", order.id)
      .eq("file_kind", "staff_result"),
  ]);

  const resultFiles = await Promise.all(
    (files || []).map(async (f) => {
      const { data: signed } = await admin.storage
        .from(f.storage_bucket)
        .createSignedUrl(f.storage_path, 900);
      return {
        id: f.id,
        file_name: f.file_name,
        mime_type: f.mime_type,
        download_url: signed?.signedUrl || null,
        expires_in_seconds: 900,
      };
    })
  );

  await logApiV1Request({
    apiClientId: ctx.apiClientId,
    apiKeyId: ctx.apiKeyId,
    environment: ctx.environment,
    method: "GET",
    path: `/api/v1/orders/${id}`,
    statusCode: 200,
    latencyMs: Date.now() - start,
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
  });

  return apiSuccess(
    {
      order: {
        id: order.id,
        order_number: order.order_number,
        reference: order.client_reference,
        status: order.status,
        fulfilment_type: order.fulfilment_type,
        is_sandbox: order.is_sandbox,
        quantity: order.quantity,
        unit_price_kobo: order.unit_price_kobo,
        total_amount_kobo: order.total_amount_kobo,
        delivery_data: order.delivery_data,
        failure_reason: order.failure_reason,
        created_at: order.created_at,
        completed_at: order.completed_at,
      },
      timeline: timeline || [],
      result_files: resultFiles,
    },
    { rateLimit: ctx.rateLimit }
  );
}
