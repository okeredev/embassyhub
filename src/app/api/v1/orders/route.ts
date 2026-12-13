import crypto from "crypto";
import { NextRequest } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { authenticateApiV1Request, logApiV1Request } from "@/lib/api-v1/auth";
import { apiError, apiSuccess } from "@/lib/api-v1/response";
import { OrderDomainError, placeOrder } from "@/lib/orders/fulfilment";
import { sanitizeFileName, validateUploadedFile } from "@/lib/validation/files";
import type { Json } from "@/lib/supabase/database.types";

const apiOrderSchema = z.object({
  service_slug: z.string().trim().min(2),
  form_fields: z.record(z.string(), z.unknown()).default({}),
  quantity: z.number().int().min(1).max(20).default(1),
  reference: z.string().trim().min(3).max(100),
  documents: z
    .array(
      z.object({
        document_label: z.string().trim().min(1),
        file_name: z.string().trim().min(1),
        mime_type: z.string().trim().optional(),
        content_base64: z.string().optional(),
        url: z.string().url().optional(),
      })
    )
    .optional(),
});

export async function POST(request: NextRequest) {
  const start = Date.now();
  const auth = await authenticateApiV1Request(request, "orders:write");
  if (!auth.ok) return auth.response;

  const { ctx } = auth;
  const idempotencyKey = request.headers.get("idempotency-key")?.trim();
  if (!idempotencyKey) {
    return apiError(
      "INVALID_FIELDS",
      "Idempotency-Key header is required on POST /api/v1/orders",
      400,
      { rateLimit: ctx.rateLimit }
    );
  }

  const rawBody = await request.text();
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawBody);
  } catch {
    return apiError("INVALID_FIELDS", "Invalid JSON body", 400, {
      rateLimit: ctx.rateLimit,
    });
  }

  const admin = createAdminSupabaseClient();
  const idemScope = `api_v1_order:${ctx.apiClientId}`;
  const reqHash = crypto.createHash("sha256").update(rawBody).digest("hex");

  const { data: existingIdem } = await admin
    .from("idempotency_keys")
    .select("*")
    .eq("scope", idemScope)
    .eq("key", idempotencyKey)
    .maybeSingle();

  if (existingIdem) {
    if (existingIdem.request_hash && existingIdem.request_hash !== reqHash) {
      return apiError(
        "INVALID_FIELDS",
        "Idempotency-Key was reused with a different request payload",
        409,
        { rateLimit: ctx.rateLimit }
      );
    }
    return apiSuccess(existingIdem.response_body, {
      status: existingIdem.response_status || 200,
      rateLimit: ctx.rateLimit,
      headers: { "X-Idempotent-Replay": "true" },
    });
  }

  const parsed = apiOrderSchema.safeParse(parsedJson);
  if (!parsed.success) {
    return apiError(
      "INVALID_FIELDS",
      parsed.error.issues[0]?.message || "Invalid order payload",
      400,
      { rateLimit: ctx.rateLimit }
    );
  }

  const uploadedFiles: Array<{
    documentLabel: string;
    fileName: string;
    mimeType: string;
    fileSizeBytes: number;
    storageBucket: string;
    storagePath: string;
  }> = [];
  const docUrls: Record<string, string> = {};

  for (const doc of parsed.data.documents || []) {
    if (doc.content_base64) {
      const buf = Buffer.from(doc.content_base64, "base64");
      const mime = doc.mime_type || "application/pdf";
      const check = validateUploadedFile({
        name: doc.file_name,
        type: mime,
        size: buf.byteLength,
      });
      if (!check.valid) {
        return apiError("INVALID_FIELDS", check.error, 400, {
          rateLimit: ctx.rateLimit,
        });
      }
      const path = `${ctx.userId}/${Date.now()}-${sanitizeFileName(doc.file_name)}`;
      const { error: upErr } = await admin.storage
        .from("order-documents")
        .upload(path, buf, { contentType: mime, upsert: false });
      if (upErr) {
        return apiError("INTERNAL_ERROR", upErr.message, 500, {
          rateLimit: ctx.rateLimit,
        });
      }
      uploadedFiles.push({
        documentLabel: doc.document_label,
        fileName: doc.file_name,
        mimeType: mime,
        fileSizeBytes: buf.byteLength,
        storageBucket: "order-documents",
        storagePath: path,
      });
    } else if (doc.url) {
      docUrls[doc.document_label] = doc.url;
    }
  }

  const mergedFormData: Record<string, unknown> = {
    ...parsed.data.form_fields,
    ...(Object.keys(docUrls).length > 0 ? { _document_urls: docUrls } : {}),
  };

  try {
    const order = await placeOrder({
      userId: ctx.userId,
      serviceSlug: parsed.data.service_slug,
      formData: mergedFormData,
      quantity: parsed.data.quantity,
      source: "api",
      apiClientId: ctx.apiClientId,
      apiPriceTier: ctx.priceTier,
      apiCustomDiscountPercent: ctx.customDiscountPercent,
      clientReference: parsed.data.reference,
      isSandbox: ctx.environment === "test",
      uploadedFiles,
      skipRequiredDocumentCheck: Object.keys(docUrls).length > 0,
    });

    const responsePayload = {
      order: {
        id: order?.id,
        order_number: order?.order_number,
        reference: order?.client_reference,
        status: order?.status,
        fulfilment_type: order?.fulfilment_type,
        is_sandbox: order?.is_sandbox,
        unit_price_kobo: order?.unit_price_kobo,
        total_amount_kobo: order?.total_amount_kobo,
        delivery_data: order?.delivery_data,
        created_at: order?.created_at,
      },
    };

    await admin.from("idempotency_keys").insert({
      scope: idemScope,
      key: idempotencyKey,
      request_hash: reqHash,
      response_status: 201,
      response_body: responsePayload as Json,
      order_id: order?.id ?? null,
    });

    await logApiV1Request({
      apiClientId: ctx.apiClientId,
      apiKeyId: ctx.apiKeyId,
      environment: ctx.environment,
      method: "POST",
      path: "/api/v1/orders",
      statusCode: 201,
      latencyMs: Date.now() - start,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });

    return apiSuccess(responsePayload, {
      status: 201,
      rateLimit: ctx.rateLimit,
    });
  } catch (err) {
    if (err instanceof OrderDomainError) {
      const codeMap =
        err.code === "SERVICE_NOT_FOUND"
          ? "NOT_FOUND"
          : err.code === "ORDER_ERROR"
            ? "INTERNAL_ERROR"
            : err.code;
      await logApiV1Request({
        apiClientId: ctx.apiClientId,
        apiKeyId: ctx.apiKeyId,
        environment: ctx.environment,
        method: "POST",
        path: "/api/v1/orders",
        statusCode: err.statusCode,
        latencyMs: Date.now() - start,
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
        errorCode: codeMap,
      });
      return apiError(codeMap, err.message, err.statusCode, {
        rateLimit: ctx.rateLimit,
        details: err.details,
      });
    }
    return apiError(
      "INTERNAL_ERROR",
      err instanceof Error ? err.message : "Order failed",
      500,
      { rateLimit: ctx.rateLimit }
    );
  }
}

export async function GET(request: NextRequest) {
  const start = Date.now();
  const auth = await authenticateApiV1Request(request, "orders:write");
  if (!auth.ok) return auth.response;

  const { ctx } = auth;
  const admin = createAdminSupabaseClient();

  const reference = request.nextUrl.searchParams.get("reference");
  if (reference) {
    const { data: order } = await admin
      .from("orders")
      .select("*, services(name, slug)")
      .eq("user_id", ctx.userId)
      .eq("client_reference", reference)
      .maybeSingle();

    if (!order) {
      return apiError("NOT_FOUND", "Order not found for reference", 404, {
        rateLimit: ctx.rateLimit,
      });
    }

    await logApiV1Request({
      apiClientId: ctx.apiClientId,
      apiKeyId: ctx.apiKeyId,
      environment: ctx.environment,
      method: "GET",
      path: "/api/v1/orders",
      statusCode: 200,
      latencyMs: Date.now() - start,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });

    return apiSuccess({ order }, { rateLimit: ctx.rateLimit });
  }

  const page = Math.max(1, Number(request.nextUrl.searchParams.get("page") || 1));
  const limit = Math.min(
    100,
    Math.max(1, Number(request.nextUrl.searchParams.get("limit") || 20))
  );
  const status = request.nextUrl.searchParams.get("status");
  const fromIdx = (page - 1) * limit;

  let query = admin
    .from("orders")
    .select(
      "id, order_number, client_reference, status, fulfilment_type, is_sandbox, quantity, unit_price_kobo, total_amount_kobo, delivery_data, created_at, completed_at, services(name, slug)",
      { count: "exact" }
    )
    .eq("api_client_id", ctx.apiClientId)
    .order("created_at", { ascending: false })
    .range(fromIdx, fromIdx + limit - 1);

  if (
    status &&
    ["submitted", "processing", "completed", "failed", "refunded"].includes(
      status
    )
  ) {
    query = query.eq(
      "status",
      status as "submitted" | "processing" | "completed" | "failed" | "refunded"
    );
  }

  const { data: orders, count } = await query;

  await logApiV1Request({
    apiClientId: ctx.apiClientId,
    apiKeyId: ctx.apiKeyId,
    environment: ctx.environment,
    method: "GET",
    path: "/api/v1/orders",
    statusCode: 200,
    latencyMs: Date.now() - start,
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
  });

  return apiSuccess(
    {
      orders: orders || [],
      pagination: {
        page,
        limit,
        total: count ?? 0,
      },
    },
    { rateLimit: ctx.rateLimit }
  );
}
