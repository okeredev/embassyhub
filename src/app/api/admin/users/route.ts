import crypto from "crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { creditWalletAtomic, debitWalletAtomic } from "@/lib/wallet";
import { emitWebhookEvent } from "@/lib/api-v1/webhooks-hook";
import { recordAdminAuditLog } from "@/lib/utils/audit";
import { getClientIp } from "@/lib/utils/ip";
import { nairaToKobo } from "@/lib/utils/currency";
import type { UserRole } from "@/types";

export async function POST(request: NextRequest) {
  const session = await getCurrentSessionUser();
  if (!session || session.profile.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const action = String(body.action || "");
  const ip = getClientIp(request);
  const ua = request.headers.get("user-agent");

  if (action === "update_user") {
    const userId = String(body.userId || "");
    const role = body.role as UserRole;
    const isSuspended = Boolean(body.isSuspended);
    const agentTierId = (body.agentTierId as string | null) || null;

    if (!userId || !["customer", "agent", "staff", "admin"].includes(role)) {
      return NextResponse.json({ error: "Invalid user update parameters" }, { status: 400 });
    }

    const { data: oldProfile } = await admin
      .from("profiles")
      .select("role, is_suspended, agent_tier_id")
      .eq("id", userId)
      .single();

    const { error } = await admin
      .from("profiles")
      .update({
        role,
        is_suspended: isSuspended,
        agent_tier_id: agentTierId,
      })
      .eq("id", userId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await recordAdminAuditLog({
      actorId: session.userId,
      actorRole: "admin",
      action: "user.update_role_status",
      entityType: "profiles",
      entityId: userId,
      oldValues: oldProfile,
      newValues: { role, is_suspended: isSuspended, agent_tier_id: agentTierId },
      ipAddress: ip,
      userAgent: ua,
    });

    return NextResponse.json({ success: true });
  }

  if (action === "wallet_adjustment") {
    const userId = String(body.userId || "");
    const txType = body.txType === "debit" ? "debit" : "credit";
    const amountNaira = Number(body.amountNaira || 0);
    const reason = String(body.reason || "").trim();

    if (!userId || !Number.isFinite(amountNaira) || amountNaira <= 0 || !reason) {
      return NextResponse.json(
        { error: "Valid user, positive amount, and reason are required" },
        { status: 400 }
      );
    }

    const amountKobo = nairaToKobo(amountNaira);
    const reference = `ADJ-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

    try {
      const result =
        txType === "credit"
          ? await creditWalletAtomic({
              userId,
              amountKobo,
              category: "admin_adjustment",
              reference,
              description: `Admin credit: ${reason}`,
              actorId: session.userId,
              metadata: { reason },
            })
          : await debitWalletAtomic({
              userId,
              amountKobo,
              category: "admin_adjustment",
              reference,
              description: `Admin debit: ${reason}`,
              actorId: session.userId,
              metadata: { reason },
            });

      const { data: apiClient } = await admin
        .from("api_clients")
        .select("id")
        .eq("user_id", userId)
        .maybeSingle();

      if (apiClient) {
        await emitWebhookEvent({
          apiClientId: apiClient.id,
          eventType: txType === "credit" ? "wallet.credited" : "wallet.debited",
          payload: {
            reference,
            amount_kobo: amountKobo,
            balance_after_kobo: result.balance_after_kobo,
            reason,
          },
        });
      }

      await recordAdminAuditLog({
        actorId: session.userId,
        actorRole: "admin",
        action: `wallet.manual_${txType}`,
        entityType: "wallets",
        entityId: result.wallet_id,
        reason,
        oldValues: { balance_kobo: result.balance_before_kobo },
        newValues: { balance_kobo: result.balance_after_kobo, amount_kobo: amountKobo },
        ipAddress: ip,
        userAgent: ua,
      });

      return NextResponse.json({ success: true, result });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Adjustment failed" },
        { status: 400 }
      );
    }
  }

  if (action === "review_agent_application") {
    const applicationId = String(body.applicationId || "");
    const decision = body.decision === "approved" ? "approved" : "rejected";
    const assignedTierId = (body.assignedTierId as string | null) || null;
    const reason = String(body.reason || "").trim();

    const { data: app } = await admin
      .from("agent_applications")
      .select("*")
      .eq("id", applicationId)
      .single();

    if (!app) {
      return NextResponse.json({ error: "Application not found" }, { status: 404 });
    }

    await admin
      .from("agent_applications")
      .update({
        status: decision,
        assigned_tier_id: assignedTierId,
        rejection_reason: decision === "rejected" ? reason || "Did not meet criteria" : null,
        reviewed_by: session.userId,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", applicationId);

    if (decision === "approved") {
      await admin
        .from("profiles")
        .update({
          role: "agent",
          agent_tier_id: assignedTierId,
        })
        .eq("id", app.user_id);
    }

    await admin.from("notifications").insert({
      user_id: app.user_id,
      channel: "in_app",
      event_type: `agent.${decision}`,
      title:
        decision === "approved"
          ? "Agent Upgrade Approved!"
          : "Agent Application Update",
      message:
        decision === "approved"
          ? "Congratulations! Your account has been upgraded to Agent reseller pricing."
          : `Your agent application was declined: ${reason || "Contact support for details."}`,
      status: "sent",
    });

    await recordAdminAuditLog({
      actorId: session.userId,
      actorRole: "admin",
      action: `agent_application.${decision}`,
      entityType: "agent_applications",
      entityId: applicationId,
      reason: reason || null,
      newValues: { status: decision, assigned_tier_id: assignedTierId },
      ipAddress: ip,
      userAgent: ua,
    });

    return NextResponse.json({ success: true });
  }

  if (action === "review_api_client") {
    const apiClientId = String(body.apiClientId || "");
    const status = String(body.status || "approved") as
      | "approved"
      | "suspended"
      | "rejected";
    const priceTier = String(body.priceTier || "agent") as
      | "customer"
      | "agent"
      | "custom";
    const customDiscountPercent =
      body.customDiscountPercent !== undefined && body.customDiscountPercent !== null
        ? Number(body.customDiscountPercent)
        : null;
    const rateLimitPerMinute = Math.max(
      10,
      Number(body.rateLimitPerMinute || 60)
    );
    const reason = String(body.reason || "").trim();

    const { data: oldClient } = await admin
      .from("api_clients")
      .select("*")
      .eq("id", apiClientId)
      .single();

    if (!oldClient) {
      return NextResponse.json({ error: "API client not found" }, { status: 404 });
    }

    await admin
      .from("api_clients")
      .update({
        status,
        price_tier: priceTier,
        custom_discount_percent: priceTier === "custom" ? customDiscountPercent : null,
        rate_limit_per_minute: rateLimitPerMinute,
        approved_by: status === "approved" ? session.userId : oldClient.approved_by,
        approved_at:
          status === "approved" ? new Date().toISOString() : oldClient.approved_at,
        rejection_reason: status === "rejected" ? reason || "Rejected by admin" : null,
      })
      .eq("id", apiClientId);

    await admin.from("notifications").insert({
      user_id: oldClient.user_id,
      channel: "in_app",
      event_type: `api_client.${status}`,
      title: `Developer API Status: ${status.toUpperCase()}`,
      message:
        status === "approved"
          ? "Your Developer API access is approved! You can now generate live and sandbox keys."
          : `Your Developer API status is now ${status}. ${reason}`,
      status: "sent",
    });

    await recordAdminAuditLog({
      actorId: session.userId,
      actorRole: "admin",
      action: `api_client.${status}`,
      entityType: "api_clients",
      entityId: apiClientId,
      reason: reason || null,
      oldValues: oldClient,
      newValues: {
        status,
        price_tier: priceTier,
        custom_discount_percent: customDiscountPercent,
        rate_limit_per_minute: rateLimitPerMinute,
      },
      ipAddress: ip,
      userAgent: ua,
    });

    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
