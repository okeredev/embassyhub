import { NextResponse, type NextRequest } from "next/server";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { checkRateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { sanitizeFileName, validateUploadedFile } from "@/lib/validation/files";
import { OrderDomainError, placeOrder } from "@/lib/orders/fulfilment";

export async function POST(request: NextRequest) {
  const session = await getCurrentSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.profile.is_suspended) {
    return NextResponse.json(
      { error: "Your account is suspended." },
      { status: 403 }
    );
  }

  const rl = await checkRateLimit(`orders:web:${session.userId}`, 20, 300);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many orders placed. Please slow down." },
      { status: 429, headers: rateLimitHeaders(rl) }
    );
  }

  const contentType = request.headers.get("content-type") || "";
  let serviceSlug = "";
  let quantity = 1;
  let formFields: Record<string, unknown> = {};
  const uploadedFiles: Array<{
    documentLabel: string;
    fileName: string;
    mimeType: string;
    fileSizeBytes: number;
    storageBucket: string;
    storagePath: string;
  }> = [];

  const admin = createAdminSupabaseClient();

  if (contentType.includes("multipart/form-data")) {
    const fd = await request.formData();
    serviceSlug = String(fd.get("serviceSlug") || "");
    quantity = Number(fd.get("quantity") || 1);
    const rawFields = fd.get("formData");
    if (typeof rawFields === "string") {
      try {
        formFields = JSON.parse(rawFields);
      } catch {
        return NextResponse.json(
          { error: "Invalid formData JSON" },
          { status: 400 }
        );
      }
    }

    for (const [key, value] of fd.entries()) {
      if (key.startsWith("doc:") && value instanceof File && value.size > 0) {
        const docKey = key.slice(4);
        const check = validateUploadedFile({
          name: value.name,
          type: value.type,
          size: value.size,
        });
        if (!check.valid) {
          return NextResponse.json({ error: check.error }, { status: 400 });
        }
        const safeName = sanitizeFileName(value.name);
        const storagePath = `${session.userId}/${Date.now()}-${docKey}-${safeName}`;
        const buf = Buffer.from(await value.arrayBuffer());
        const { error: uploadErr } = await admin.storage
          .from("order-documents")
          .upload(storagePath, buf, {
            contentType: value.type,
            upsert: false,
          });
        if (uploadErr) {
          return NextResponse.json(
            { error: `Document upload failed: ${uploadErr.message}` },
            { status: 500 }
          );
        }
        uploadedFiles.push({
          documentLabel: docKey,
          fileName: value.name,
          mimeType: value.type,
          fileSizeBytes: value.size,
          storageBucket: "order-documents",
          storagePath,
        });
      }
    }
  } else {
    let body: {
      serviceSlug?: string;
      quantity?: number;
      formData?: Record<string, unknown>;
    };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }
    serviceSlug = body.serviceSlug || "";
    quantity = Number(body.quantity || 1);
    formFields = body.formData || {};
  }

  if (!serviceSlug) {
    return NextResponse.json(
      { error: "serviceSlug is required" },
      { status: 400 }
    );
  }

  try {
    const order = await placeOrder({
      userId: session.userId,
      serviceSlug,
      formData: formFields,
      quantity,
      source: "web",
      uploadedFiles,
    });

    return NextResponse.json(
      { success: true, order },
      { status: 201, headers: rateLimitHeaders(rl) }
    );
  } catch (err) {
    if (err instanceof OrderDomainError) {
      return NextResponse.json(
        { error: err.message, code: err.code, details: err.details },
        { status: err.statusCode, headers: rateLimitHeaders(rl) }
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Order failed" },
      { status: 500 }
    );
  }
}
