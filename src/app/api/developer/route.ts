import crypto from "crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { apiClientApplicationSchema } from "@/lib/validation/schemas";
import { generateApiKey } from "@/lib/api-v1/keys";
import { replayWebhookDelivery } from "@/lib/api-v1/webhooks";

const createKeySchema = z.object({
  name: z.string().trim().min(2).max(80),
  environment: z.enum(["live", "test"]),
  scopes: z
    .array(
      z.enum(["services:read", "orders:write", "wallet:read", "webhooks:manage"])
    )
    .min(1),
  ipWhitelist: z.array(z.string().trim().min(3)).default([]),
});

export async function POST(request: NextRequest) {
  const session = await getCurrentSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const action = String(body.action || "");

  if (action === "apply") {
    const parsed = apiClientApplicationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid details" },
        { status: 400 }
      );
    }

    const { data: existing } = await admin
      .from("api_clients")
      .select("id")
      .eq("user_id", session.userId)
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        { error: "API client application already exists for your account." },
        { status: 409 }
      );
    }

    const { data, error } = await admin
      .from("api_clients")
      .insert({
        user_id: session.userId,
        business_name: parsed.data.businessName,
        website_url: parsed.data.websiteUrl || null,
        use_case: parsed.data.useCase,
        status: "pending",
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ client: data }, { status: 201 });
  }

  // All key & webhook actions require an approved api_client
  const { data: client } = await admin
    .from("api_clients")
    .select("*")
    .eq("user_id", session.userId)
    .single();

  if (!client || client.status !== "approved") {
    return NextResponse.json(
      { error: "Your Developer API account must be approved first." },
      { status: 403 }
    );
  }

  if (action === "create_key") {
    const parsed = createKeySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid key configuration" },
        { status: 400 }
      );
    }

    const { rawKey, keyPrefix, keyHash } = generateApiKey(
      parsed.data.environment
    );

    const { data: created, error } = await admin
      .from("api_keys")
      .insert({
        api_client_id: client.id,
        name: parsed.data.name,
        environment: parsed.data.environment,
        key_prefix: keyPrefix,
        key_hash: keyHash,
        scopes: parsed.data.scopes,
        ip_whitelist: parsed.data.ipWhitelist,
        is_active: true,
      })
      .select("id, name, environment, key_prefix, scopes, ip_whitelist, is_active, created_at")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ key: created, rawKey }, { status: 201 });
  }

  if (action === "revoke_key") {
    const keyId = String(body.keyId || "");
    await admin
      .from("api_keys")
      .update({ is_active: false, revoked_at: new Date().toISOString() })
      .eq("id", keyId)
      .eq("api_client_id", client.id);

    return NextResponse.json({ success: true });
  }

  if (action === "rotate_key") {
    const keyId = String(body.keyId || "");
    const { data: oldKey } = await admin
      .from("api_keys")
      .select("*")
      .eq("id", keyId)
      .eq("api_client_id", client.id)
      .single();

    if (!oldKey) {
      return NextResponse.json({ error: "API key not found" }, { status: 404 });
    }

    const { rawKey, keyPrefix, keyHash } = generateApiKey(oldKey.environment);

    await admin
      .from("api_keys")
      .update({ is_active: false, revoked_at: new Date().toISOString() })
      .eq("id", oldKey.id);

    const { data: created, error } = await admin
      .from("api_keys")
      .insert({
        api_client_id: client.id,
        name: `${oldKey.name} (Rotated)`,
        environment: oldKey.environment,
        key_prefix: keyPrefix,
        key_hash: keyHash,
        scopes: oldKey.scopes,
        ip_whitelist: oldKey.ip_whitelist,
        is_active: true,
      })
      .select("id, name, environment, key_prefix, scopes, ip_whitelist, is_active, created_at")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ key: created, rawKey }, { status: 201 });
  }

  if (action === "create_webhook") {
    const url = String(body.url || "");
    if (!/^https?:\/\/.+/.test(url)) {
      return NextResponse.json({ error: "Valid URL is required" }, { status: 400 });
    }
    const events = Array.isArray(body.events) && body.events.length
      ? (body.events as string[])
      : [
          "order.processing",
          "order.completed",
          "order.failed",
          "order.refunded",
          "wallet.credited",
          "wallet.debited",
        ];

    const signingSecret = `whsec_${crypto.randomBytes(24).toString("hex")}`;
    const { data, error } = await admin
      .from("webhook_endpoints")
      .insert({
        api_client_id: client.id,
        url,
        signing_secret: signingSecret,
        events,
        is_active: true,
      })
      .select("id, url, events, is_active, created_at")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json(
      { webhook: data, signingSecret },
      { status: 201 }
    );
  }

  if (action === "delete_webhook") {
    const webhookId = String(body.webhookId || "");
    await admin
      .from("webhook_endpoints")
      .delete()
      .eq("id", webhookId)
      .eq("api_client_id", client.id);
    return NextResponse.json({ success: true });
  }

  if (action === "replay_delivery") {
    const deliveryId = String(body.deliveryId || "");
    try {
      const delivery = await replayWebhookDelivery(deliveryId, client.id);
      return NextResponse.json({ delivery });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Replay failed" },
        { status: 404 }
      );
    }
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
