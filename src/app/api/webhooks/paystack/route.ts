import { NextResponse, type NextRequest } from "next/server";
import { verifyPaystackWebhookSignature } from "@/lib/payments/paystack";
import { settlePaystackFunding } from "@/lib/wallet";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-paystack-signature");
  const secretKey = process.env.PAYSTACK_SECRET_KEY || "";

  if (!verifyPaystackWebhookSignature(rawBody, signature, secretKey)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: {
    event?: string;
    data?: { reference?: string; id?: number | string };
  };
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const event = payload.event;
  const reference = payload.data?.reference;

  if (event !== "charge.success" || !reference) {
    return NextResponse.json({ received: true, ignored: true });
  }

  const admin = createAdminSupabaseClient();
  const idemKey = `charge.success:${reference}`;

  const { data: existingIdem } = await admin
    .from("idempotency_keys")
    .select("id")
    .eq("scope", "paystack_webhook")
    .eq("key", idemKey)
    .maybeSingle();

  if (existingIdem) {
    return NextResponse.json({ received: true, idempotent: true });
  }

  try {
    const result = await settlePaystackFunding(reference);

    await admin.from("idempotency_keys").upsert(
      {
        scope: "paystack_webhook",
        key: idemKey,
        response_status: 200,
        response_body: result as unknown as Json,
      },
      { onConflict: "scope,key" }
    );

    return NextResponse.json({ received: true, ...result });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Webhook settlement error",
      },
      { status: 500 }
    );
  }
}
