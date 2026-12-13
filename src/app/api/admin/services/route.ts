import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { recordAdminAuditLog } from "@/lib/utils/audit";
import { getClientIp } from "@/lib/utils/ip";
import type { Json } from "@/lib/supabase/database.types";

const serviceMutationSchema = z.object({
  id: z.string().uuid().optional(),
  category_id: z.string().uuid(),
  name: z.string().trim().min(2).max(150),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens"),
  short_description: z.string().trim().min(5).max(280),
  description: z.string().trim().min(5),
  customer_price_kobo: z.coerce.number().int().min(0),
  agent_price_kobo: z.coerce.number().int().min(0),
  cost_price_kobo: z.coerce.number().int().min(0),
  is_available: z.boolean(),
  is_featured: z.boolean(),
  fulfilment_type: z.enum(["automatic", "manual"]),
  allow_manual_fallback: z.boolean().default(false),
  vtu_provider_code: z.string().trim().nullable().optional(),
  vtu_service_type: z.string().trim().nullable().optional(),
  image_url: z.string().trim().nullable().optional(),
  estimated_time: z.string().trim().min(2).max(80),
  form_schema: z.array(z.any()).default([]),
  required_documents: z.array(z.any()).default([]),
});

export async function POST(request: NextRequest) {
  const session = await getCurrentSessionUser();
  if (!session || session.profile.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = serviceMutationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid service fields" },
      { status: 400 }
    );
  }

  const admin = createAdminSupabaseClient();
  const payload = {
    category_id: parsed.data.category_id,
    name: parsed.data.name,
    slug: parsed.data.slug,
    short_description: parsed.data.short_description,
    description: parsed.data.description,
    customer_price_kobo: parsed.data.customer_price_kobo,
    agent_price_kobo: parsed.data.agent_price_kobo,
    cost_price_kobo: parsed.data.cost_price_kobo,
    is_available: parsed.data.is_available,
    is_featured: parsed.data.is_featured,
    fulfilment_type: parsed.data.fulfilment_type,
    allow_manual_fallback: parsed.data.allow_manual_fallback,
    vtu_provider_code: parsed.data.vtu_provider_code || null,
    vtu_service_type: parsed.data.vtu_service_type || null,
    image_url: parsed.data.image_url || null,
    estimated_time: parsed.data.estimated_time,
    form_schema: parsed.data.form_schema as Json,
    required_documents: parsed.data.required_documents as Json,
  };

  if (parsed.data.id) {
    const { data: oldSvc } = await admin
      .from("services")
      .select("*")
      .eq("id", parsed.data.id)
      .single();

    const { data, error } = await admin
      .from("services")
      .update(payload)
      .eq("id", parsed.data.id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await recordAdminAuditLog({
      actorId: session.userId,
      actorRole: "admin",
      action: "service.update",
      entityType: "services",
      entityId: data.id,
      oldValues: oldSvc,
      newValues: data,
      ipAddress: getClientIp(request),
      userAgent: request.headers.get("user-agent"),
    });

    return NextResponse.json({ service: data });
  }

  const { data, error } = await admin
    .from("services")
    .insert(payload)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await recordAdminAuditLog({
    actorId: session.userId,
    actorRole: "admin",
    action: "service.create",
    entityType: "services",
    entityId: data.id,
    newValues: data,
    ipAddress: getClientIp(request),
    userAgent: request.headers.get("user-agent"),
  });

  return NextResponse.json({ service: data }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const session = await getCurrentSessionUser();
  if (!session || session.profile.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const id = request.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing service id" }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const { data: oldSvc } = await admin
    .from("services")
    .select("*")
    .eq("id", id)
    .single();

  const { error } = await admin.from("services").delete().eq("id", id);
  if (error) {
    return NextResponse.json(
      {
        error:
          "Cannot delete a service that already has orders. Toggle availability off instead.",
      },
      { status: 409 }
    );
  }

  await recordAdminAuditLog({
    actorId: session.userId,
    actorRole: "admin",
    action: "service.delete",
    entityType: "services",
    entityId: id,
    oldValues: oldSvc,
    ipAddress: getClientIp(request),
    userAgent: request.headers.get("user-agent"),
  });

  return NextResponse.json({ success: true });
}
