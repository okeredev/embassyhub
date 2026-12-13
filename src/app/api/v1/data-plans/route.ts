import { NextRequest } from "next/server";
import { authenticateApiV1Request, logApiV1Request } from "@/lib/api-v1/auth";
import { apiSuccess } from "@/lib/api-v1/response";
import { resolveServicePriceKobo } from "@/lib/pricing";
import { getVtuProvider } from "@/lib/vtu";

export async function GET(request: NextRequest) {
  const start = Date.now();
  const auth = await authenticateApiV1Request(request, "services:read");
  if (!auth.ok) return auth.response;

  const { ctx } = auth;
  const network = request.nextUrl.searchParams.get("network") || undefined;
  const vtu = await getVtuProvider(ctx.environment === "test");
  const plans = await vtu.getDataPlans(network);

  const priced = plans.map((p) => {
    const res = resolveServicePriceKobo({
      service: {
        customer_price_kobo: p.priceKobo,
        agent_price_kobo: p.agentPriceKobo,
        cost_price_kobo: p.costPriceKobo,
      },
      apiPriceTier: ctx.priceTier,
      apiCustomDiscountPercent: ctx.customDiscountPercent,
    });
    return {
      code: p.code,
      network: p.network,
      name: p.name,
      validity: p.validity,
      price_kobo: res.unitPriceKobo,
      price_ngn: res.unitPriceKobo / 100,
      retail_price_kobo: p.priceKobo,
    };
  });

  await logApiV1Request({
    apiClientId: ctx.apiClientId,
    apiKeyId: ctx.apiKeyId,
    environment: ctx.environment,
    method: "GET",
    path: "/api/v1/data-plans",
    statusCode: 200,
    latencyMs: Date.now() - start,
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
  });

  return apiSuccess(
    { network: network || "all", plans: priced },
    { rateLimit: ctx.rateLimit }
  );
}
