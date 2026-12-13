import { NextResponse, type NextRequest } from "next/server";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { sanitizeFileName, validateUploadedFile } from "@/lib/validation/files";
import { transitionManualOrderStatus } from "@/lib/orders/fulfilment";
import { recordAdminAuditLog } from "@/lib/utils/audit";
import { getClientIp } from "@/lib/utils/ip";
import type { OrderStatus } from "@/types";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.profile.role !== "staff" && session.profile.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const admin = createAdminSupabaseClient();

  const { data: order } = await admin
    .from("orders")
    .select("*")
    .eq("id", id)
    .single();

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const fd = await request.formData();
  const action = String(fd.get("action") || "update");
  const note = String(fd.get("note") || "").trim();
  const staffNotes = fd.has("staffNotes")
    ? String(fd.get("staffNotes") || "")
    : undefined;
  const deliveryText = String(fd.get("deliveryText") || "").trim();

  // Upload optional result files
  const uploadedResults: File[] = [];
  for (const [k, v] of fd.entries()) {
    if (k === "resultFiles" && v instanceof File && v.size > 0) {
      const check = validateUploadedFile({
        name: v.name,
        type: v.type,
        size: v.size,
      });
      if (!check.valid) {
        return NextResponse.json({ error: check.error }, { status: 400 });
      }
      uploadedResults.push(v);
    }
  }

  for (const file of uploadedResults) {
    const safeName = sanitizeFileName(file.name);
    const storagePath = `${order.id}/${Date.now()}-${safeName}`;
    const buf = Buffer.from(await file.arrayBuffer());
    const { error: uploadErr } = await admin.storage
      .from("order-results")
      .upload(storagePath, buf, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadErr) {
      return NextResponse.json(
        { error: `Failed to upload result file: ${uploadErr.message}` },
        { status: 500 }
      );
    }

    await admin.from("order_files").insert({
      order_id: order.id,
      uploaded_by: session.userId,
      file_kind: "staff_result",
      document_label: "Result File",
      file_name: file.name,
      mime_type: file.type,
      file_size_bytes: file.size,
      storage_bucket: "order-results",
      storage_path: storagePath,
    });
  }

  let newStatus: OrderStatus = order.status;
  if (action === "claim" || action === "processing") {
    newStatus = "processing";
  } else if (action === "complete") {
    newStatus = "completed";
  } else if (action === "fail") {
    newStatus = "failed";
  }

  const deliveryData = deliveryText ? { result_output: deliveryText } : undefined;

  await transitionManualOrderStatus({
    orderId: order.id,
    actorId: session.userId,
    newStatus,
    note: note || undefined,
    staffNotes,
    deliveryData,
    assignToActor: action === "claim" || !order.assigned_staff_id,
  });

  await recordAdminAuditLog({
    actorId: session.userId,
    actorRole: session.profile.role,
    action: `order.staff_${action}`,
    entityType: "orders",
    entityId: order.id,
    reason: note || null,
    oldValues: { status: order.status },
    newValues: { status: newStatus, uploadedFilesCount: uploadedResults.length },
    ipAddress: getClientIp(request),
    userAgent: request.headers.get("user-agent"),
  });

  return NextResponse.json({ success: true });
}
