import { NextResponse, type NextRequest } from "next/server";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { recordAdminAuditLog } from "@/lib/utils/audit";
import { getClientIp } from "@/lib/utils/ip";

export async function PATCH(request: NextRequest) {
  const session = await getCurrentSessionUser();
  if (!session || session.profile.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: { orderId?: string; assignedStaffId?: string | null };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  if (!body.orderId) {
    return NextResponse.json({ error: "orderId is required" }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const { data: oldOrder } = await admin
    .from("orders")
    .select("assigned_staff_id")
    .eq("id", body.orderId)
    .single();

  const { error } = await admin
    .from("orders")
    .update({ assigned_staff_id: body.assignedStaffId || null })
    .eq("id", body.orderId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await recordAdminAuditLog({
    actorId: session.userId,
    actorRole: "admin",
    action: "order.assign_staff",
    entityType: "orders",
    entityId: body.orderId,
    oldValues: oldOrder,
    newValues: { assigned_staff_id: body.assignedStaffId || null },
    ipAddress: getClientIp(request),
    userAgent: request.headers.get("user-agent"),
  });

  return NextResponse.json({ success: true });
}
