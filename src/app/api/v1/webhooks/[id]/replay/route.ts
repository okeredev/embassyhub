import { NextRequest } from "next/server";
import { authenticateApiV1Request } from "@/lib/api-v1/auth";
import { apiError, apiSuccess } from "@/lib/api-v1/response";
import { replayWebhookDelivery } from "@/lib/api-v1/webhooks";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateApiV1Request(request, "webhooks:manage");
  if (!auth.ok) return auth.response;

  const { ctx } = auth;
  const { id } = await params;

  try {
    const delivery = await replayWebhookDelivery(id, ctx.apiClientId);
    return apiSuccess({ delivery }, { rateLimit: ctx.rateLimit });
  } catch (err) {
    return apiError(
      "NOT_FOUND",
      err instanceof Error ? err.message : "Delivery not found",
      404,
      { rateLimit: ctx.rateLimit }
    );
  }
}
