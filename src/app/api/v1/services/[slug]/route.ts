import { NextRequest } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { authenticateApiV1Request, logApiV1Request } from "@/lib/api-v1/auth";
import { apiError, apiSuccess } from "@/lib/api-v1/response";
import { resolveServicePriceKobo } from "@/lib/pricing";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const start = Date.now();
  const auth = await authenticateApiV1Request(request, "services:read");
  if (!auth.ok) return auth.response;

  const { ctx } = auth;
  const { slug } = await params;
  const admin = createAdminSupabaseClient();

  const { data: s } = await admin
    .from("services")
    .select(
      "id, name, slug, short_description, description, customer_price_kobo, agent_price_kobo, cost_price_kobo, is_available, fulfilment_type, form_schema, required_documents, estimated_time, service_categories(name, slug)"
    )
    .eq("slug", slug)
    .maybeSingle();

  if (!s) {
    await logApiV1Request({
      apiClientId: ctx.apiClientId,
      apiKeyId: ctx.apiKeyId,
      environment: ctx.environment,
      method: "GET",
      path: `/api/v1/services/${slug}`,
      statusCode: 404,
      latencyMs: Date.now() - start,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
      errorCode: "NOT_FOUND",
    });
    return apiError("NOT_FOUND", "Service not found", 404, {
      rateLimit: ctx.rateLimit,
    });
  }

  const cat = s.service_categories as unknown as {
    name?: string;
    slug?: string;
  } | null;
  const resolved = resolveServicePriceKobo({
    service: {
      customer_price_kobo: s.customer_price_kobo,
      agent_price_kobo: s.agent_price_kobo,
      cost_price_kobo: s.cost_price_kobo,
    },
    apiPriceTier: ctx.priceTier,
    apiCustomDiscountPercent: ctx.customDiscountPercent,
  });

  await logApiV1Request({
    apiClientId: ctx.apiClientId,
    apiKeyId: ctx.apiKeyId,
    environment: ctx.environment,
    method: "GET",
    path: `/api/v1/services/${slug}`,
    statusCode: 200,
    latencyMs: Date.now() - start,
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
  });

  return apiSuccess(
    {
      slug: s.slug,
      name: s.name,
      category: cat?.slug || null,
      category_name: cat?.name || null,
      short_description: s.short_description,
      description: s.description,
      price_kobo: resolved.unitPriceKobo,
      price_ngn: resolved.unitPriceKobo / 100,
      retail_price_kobo: s.customer_price_kobo,
      is_available: s.is_available,
      fulfilment_type: s.fulfilment_type,
      estimated_time: s.estimated_time,
      form_schema: s.form_schema,
      required_documents: s.required_documents,
    },
    { rateLimit: ctx.rateLimit }
  );
}
