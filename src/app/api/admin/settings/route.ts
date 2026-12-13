import { NextResponse, type NextRequest } from "next/server";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { recordAdminAuditLog } from "@/lib/utils/audit";
import { getClientIp } from "@/lib/utils/ip";
import type { Json } from "@/lib/supabase/database.types";

const ALLOWED_KEYS = new Set([
  "brand",
  "announcement_banner",
  "bank_accounts",
  "paystack_config",
  "vtu_policy",
  "notification_templates",
]);

const PUBLIC_KEYS = new Set([
  "brand",
  "announcement_banner",
  "bank_accounts",
  "paystack_config",
]);

export async function POST(request: NextRequest) {
  const session = await getCurrentSessionUser();
  if (!session || session.profile.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: { key?: string; value?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!body.key || !ALLOWED_KEYS.has(body.key)) {
    return NextResponse.json({ error: "Invalid setting key" }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const { data: oldRow } = await admin
    .from("settings")
    .select("value")
    .eq("key", body.key)
    .maybeSingle();

  const { error } = await admin.from("settings").upsert(
    {
      key: body.key,
      value: body.value as Json,
      is_public: PUBLIC_KEYS.has(body.key),
      updated_by: session.userId,
    },
    { onConflict: "key" }
  );

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await recordAdminAuditLog({
    actorId: session.userId,
    actorRole: "admin",
    action: "settings.update",
    entityType: "settings",
    entityId: body.key,
    oldValues: oldRow?.value ?? null,
    newValues: body.value,
    ipAddress: getClientIp(request),
    userAgent: request.headers.get("user-agent"),
  });

  return NextResponse.json({ success: true });
}
