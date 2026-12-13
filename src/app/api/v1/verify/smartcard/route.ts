import { NextRequest } from "next/server";
import { z } from "zod";
import { authenticateApiV1Request, logApiV1Request } from "@/lib/api-v1/auth";
import { apiError, apiSuccess } from "@/lib/api-v1/response";
import { getVtuProvider } from "@/lib/vtu";

const verifySmartcardSchema = z.object({
  provider: z.enum(["dstv", "gotv", "startimes"]),
  smartcard_number: z.string().trim().min(6),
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

  const parsed = verifySmartcardSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      "INVALID_FIELDS",
      parsed.error.issues[0]?.message || "Invalid smartcard parameters",
      400,
      { rateLimit: ctx.rateLimit }
    );
  }

  const vtu = await getVtuProvider(ctx.environment === "test");
  const result = await vtu.verifySmartcard({
    provider: parsed.data.provider,
    smartcardNumber: parsed.data.smartcard_number,
  });

  await logApiV1Request({
    apiClientId: ctx.apiClientId,
    apiKeyId: ctx.apiKeyId,
    environment: ctx.environment,
    method: "POST",
    path: "/api/v1/verify/smartcard",
    statusCode: 200,
    latencyMs: Date.now() - start,
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
  });

  return apiSuccess(
    {
      valid: result.valid,
      customer_name: result.customerName,
      current_bouquet: result.currentBouquet || null,
    },
    { rateLimit: ctx.rateLimit }
  );
}
