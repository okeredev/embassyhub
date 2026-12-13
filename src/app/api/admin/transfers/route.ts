import { NextResponse, type NextRequest } from "next/server";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { emitWebhookEvent } from "@/lib/api-v1/webhooks-hook";
import { recordAdminAuditLog } from "@/lib/utils/audit";
import { getClientIp } from "@/lib/utils/ip";
import { formatNaira } from "@/lib/utils/currency";

export async function POST(request: NextRequest) {
  const session = await getCurrentSessionUser();
  if (!session || session.profile.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: {
    fundingId?: string;
    decision?: "approve" | "reject";
    rejectionReason?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  if (!body.fundingId || !body.decision) {
    return NextResponse.json(
      { error: "fundingId and decision are required" },
      { status: 400 }
    );
  }

  const admin = createAdminSupabaseClient();
  const { data: reqRow } = await admin
    .from("funding_requests")
    .select("*")
    .eq("id", body.fundingId)
    .single();

  if (!reqRow) {
    return NextResponse.json(
      { error: "Funding request not found" },
      { status: 404 }
    );
  }

  if (body.decision === "approve") {
    const { data, error } = await admin.rpc("approve_funding_request", {
      p_funding_id: body.fundingId,
      p_actor_id: session.userId,
    });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await admin.from("notifications").insert({
      user_id: reqRow.user_id,
      channel: "in_app",
      event_type: "wallet.credited",
      title: "Bank Transfer Approved",
      message: `Your bank transfer of ${formatNaira(reqRow.amount_kobo)} (${reqRow.reference}) has been approved and credited.`,
      status: "sent",
    });

    const { data: apiClient } = await admin
      .from("api_clients")
      .select("id")
      .eq("user_id", reqRow.user_id)
      .maybeSingle();

    if (apiClient) {
      await emitWebhookEvent({
        apiClientId: apiClient.id,
        eventType: "wallet.credited",
        payload: {
          reference: reqRow.reference,
          amount_kobo: reqRow.amount_kobo,
          method: "bank_transfer",
        },
      });
    }

    await recordAdminAuditLog({
      actorId: session.userId,
      actorRole: "admin",
      action: "funding.approve",
      entityType: "funding_requests",
      entityId: body.fundingId,
      oldValues: { status: reqRow.status },
      newValues: { status: "approved", rpc: data },
      ipAddress: getClientIp(request),
      userAgent: request.headers.get("user-agent"),
    });

    return NextResponse.json({ success: true, result: data });
  }

  const reason = body.rejectionReason?.trim();
  if (!reason) {
    return NextResponse.json(
      { error: "Rejection reason is required" },
      { status: 400 }
    );
  }

  if (reqRow.status !== "pending") {
    return NextResponse.json(
      { error: "Transfer has already been reviewed" },
      { status: 409 }
    );
  }

  await admin
    .from("funding_requests")
    .update({
      status: "rejected",
      rejection_reason: reason,
      reviewed_by: session.userId,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", body.fundingId);

  await admin.from("notifications").insert({
    user_id: reqRow.user_id,
    channel: "in_app",
    event_type: "funding.rejected",
    title: "Bank Transfer Rejected",
    message: `Your transfer (${reqRow.reference}) was rejected: ${reason}`,
    status: "sent",
  });

  await recordAdminAuditLog({
    actorId: session.userId,
    actorRole: "admin",
    action: "funding.reject",
    entityType: "funding_requests",
    entityId: body.fundingId,
    reason,
    oldValues: { status: reqRow.status },
    newValues: { status: "rejected", reason },
    ipAddress: getClientIp(request),
    userAgent: request.headers.get("user-agent"),
  });

  return NextResponse.json({ success: true });
}
