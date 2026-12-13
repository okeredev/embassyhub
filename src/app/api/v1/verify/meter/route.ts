import { NextRequest } from "next/server";
import { z } from "zod";
import { authenticateApiV1Request, logApiV1Request } from "@/lib/api-v1/auth";
import { apiError, apiSuccess } from "@/lib/api-v1/response";
import { getVtuProvider } from "@/lib/vtu";

const verifyMeterSchema = z.object({
  disco: z.string().trim().min(2),
  meter_number: z.string().trim().min(6),
  meter_type: z.enum(["prepaid", "postpaid"]).default("prepaid"),
});

export async function POST(request: NextRequest) {
  const start = Date.now();
  const auth = await authenticateApiV1Request(request, "services:read");
  if (!auth.ok) return auth.response;

  const { ctx } = auth;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("INVALID_FIELDS", "Invalid JSON body", 400, {
      rateLimit: ctx.rateLimit,
    });
  }

  const parsed = verifyMeterSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      "INVALID_FIELDS",
      parsed.error.issues[0]?.message || "Invalid meter parameters",
      400,
      { rateLimit: ctx.rateLimit }
    );
  }

  const vtu = await getVtuProvider(ctx.environment === "test");
  const result = await vtu.verifyMeter({
    disco: parsed.data.disco,
    meterNumber: parsed.data.meter_number,
    meterType: parsed.data.meter_type,
  });

  await logApiV1Request({
    apiClientId: ctx.apiClientId,
    apiKeyId: ctx.apiKeyId,
    environment: ctx.environment,
    method: "POST",
    path: "/api/v1/verify/meter",
    statusCode: 200,
    latencyMs: Date.now() - start,
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
  });

  return apiSuccess(
    {
      valid: result.valid,
      customer_name: result.customerName,
      address: result.address || null,
      meter_type: result.meterType || parsed.data.meter_type,
    },
    { rateLimit: ctx.rateLimit }
  );
}
