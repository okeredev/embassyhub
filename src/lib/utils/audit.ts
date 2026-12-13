import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";
import type { UserRole } from "@/types";

export async function recordAdminAuditLog(params: {
  actorId: string;
  actorRole: UserRole;
  action: string;
  entityType: string;
  entityId?: string | null;
  reason?: string | null;
  oldValues?: unknown;
  newValues?: unknown;
  ipAddress?: string | null;
  userAgent?: string | null;
}) {
  const admin = createAdminSupabaseClient();
  await admin.from("audit_logs").insert({
    actor_id: params.actorId,
    actor_role: params.actorRole,
    action: params.action,
    entity_type: params.entityType,
    entity_id: params.entityId ?? null,
    reason: params.reason ?? null,
    old_values: (params.oldValues ?? null) as Json | null,
    new_values: (params.newValues ?? null) as Json | null,
    ip_address: params.ipAddress ?? null,
    user_agent: params.userAgent ?? null,
  });
}
