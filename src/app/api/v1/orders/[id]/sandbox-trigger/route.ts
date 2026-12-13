import { NextRequest } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { authenticateApiV1Request } from "@/lib/api-v1/auth";
import { apiError, apiSuccess } from "@/lib/api-v1/response";
import { transitionManualOrderStatus } from "@/lib/orders/fulfilment";

const triggerSchema = z.object({
  status: z.enum(["processing", "completed", "failed", "refunded"]),
  note: z.string().optional(),
  delivery_data: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateApiV1Request(request, "orders:write");
  if (!auth.ok) return auth.response;

  const { ctx } = auth;
  if (ctx.environment !== "test") {
    return apiError(
      "FORBIDDEN",
      "Sandbox status triggers are only allowed with sk_test_ keys",
      403,
      { rateLimit: ctx.rateLimit }
    );
  }

  const { id } = await params;
  const admin = createAdminSupabaseClient();
  const { data: order } = await admin
    .from("orders")
    .select("*")
    .eq("id", id)
    .eq("api_client_id", ctx.apiClientId)
    .eq("is_sandbox", true)
    .maybeSingle();

  if (!order) {
    return apiError("NOT_FOUND", "Sandbox order not found", 404, {
      rateLimit: ctx.rateLimit,
    });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("INVALID_FIELDS", "Invalid JSON body", 400, {
      rateLimit: ctx.rateLimit,
    });
  }

  const parsed = triggerSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("INVALID_FIELDS", "Invalid trigger status", 400, {
      rateLimit: ctx.rateLimit,
    });
  }

  await transitionManualOrderStatus({
    orderId: order.id,
    actorId: ctx.userId,
    newStatus: parsed.data.status,
    note: parsed.data.note || `Sandbox triggered status: ${parsed.data.status}`,
    deliveryData: parsed.data.delivery_data,
  });

  const { data: updated } = await admin
    .from("orders")
    .select("id, order_number, status, delivery_data")
    .eq("id", order.id)
    .single();

  return apiSuccess(
    {
      sandbox: true,
      order: updated,
    },
    { rateLimit: ctx.rateLimit }
  );
}
