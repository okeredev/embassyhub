import { NextRequest } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { authenticateApiV1Request, logApiV1Request } from "@/lib/api-v1/auth";
import { apiSuccess } from "@/lib/api-v1/response";
import { resolveServicePriceKobo } from "@/lib/pricing";

export async function GET(request: NextRequest) {
  const start = Date.now();
  const auth = await authenticateApiV1Request(request, "services:read");
  if (!auth.ok) return auth.response;

  const { ctx } = auth;
  const admin = createAdminSupabaseClient();

  const categorySlug = request.nextUrl.searchParams.get("category");
  const { data: services } = await admin
    .from("services")
    .select(
      "id, name, slug, short_description, customer_price_kobo, agent_price_kobo, cost_price_kobo, is_available, fulfilment_type, form_schema, required_documents, estimated_time, service_categories(name, slug)"
    )
    .order("sort_order", { ascending: true });

  const mapped = (services || [])
    .filter((s) => {
      if (!categorySlug) return true;
      const cat = s.service_categories as unknown as { slug?: string } | null;
      return cat?.slug === categorySlug;
    })
    .map((s) => {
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

      return {
        slug: s.slug,
        name: s.name,
        category: cat?.slug || null,
        category_name: cat?.name || null,
        short_description: s.short_description,
        price_kobo: resolved.unitPriceKobo,
        price_ngn: resolved.unitPriceKobo / 100,
        retail_price_kobo: s.customer_price_kobo,
        is_available: s.is_available,
        fulfilment_type: s.fulfilment_type,
        estimated_time: s.estimated_time,
        required_fields: s.form_schema,
        required_documents: s.required_documents,
      };
    });

  await logApiV1Request({
    apiClientId: ctx.apiClientId,
    apiKeyId: ctx.apiKeyId,
    environment: ctx.environment,
    method: "GET",
    path: "/api/v1/services",
    statusCode: 200,
    latencyMs: Date.now() - start,
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
  });

  return apiSuccess(
    {
      price_tier: ctx.priceTier,
      services: mapped,
    },
    { rateLimit: ctx.rateLimit }
  );
}
