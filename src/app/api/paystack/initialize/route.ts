import crypto from "crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { paystackInitializeSchema } from "@/lib/validation/schemas";
import {
  calculatePaystackFeeKobo,
  initializePaystackTransaction,
} from "@/lib/payments/paystack";
import { getPaystackConfig } from "@/lib/wallet";
import { checkRateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { nairaToKobo } from "@/lib/utils/currency";

export async function POST(request: NextRequest) {
  const session = await getCurrentSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = await checkRateLimit(`wallet:paystack_init:${session.userId}`, 10, 300);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many funding attempts. Please wait a moment." },
      { status: 429, headers: rateLimitHeaders(rl) }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = paystackInitializeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid funding amount" },
      { status: 400 }
    );
  }

  const config = await getPaystackConfig();
  const amountKobo = nairaToKobo(parsed.data.amountNaira);

  if (amountKobo < config.min_funding_kobo || amountKobo > config.max_funding_kobo) {
    return NextResponse.json(
      {
        error: `Amount must be between ₦${config.min_funding_kobo / 100} and ₦${config.max_funding_kobo / 100}`,
      },
      { status: 400 }
    );
  }

  const feeKobo = calculatePaystackFeeKobo(amountKobo, config);
  const totalPaidKobo = amountKobo + feeKobo;
  const reference = `PS-${Date.now()}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

  const admin = createAdminSupabaseClient();
  const { data: wallet } = await admin
    .from("wallets")
    .select("id")
    .eq("user_id", session.userId)
    .single();

  if (!wallet) {
    return NextResponse.json({ error: "Wallet not found" }, { status: 404 });
  }

  const { error: insertError } = await admin.from("funding_requests").insert({
    user_id: session.userId,
    wallet_id: wallet.id,
    method: "paystack",
    amount_kobo: amountKobo,
    fee_kobo: feeKobo,
    total_paid_kobo: totalPaidKobo,
    reference,
    status: "pending",
  });

  if (insertError) {
    return NextResponse.json(
      { error: "Unable to create funding request" },
      { status: 500 }
    );
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin;

  try {
    const paystack = await initializePaystackTransaction({
      email: session.email,
      amountKobo: totalPaidKobo,
      reference,
      callbackUrl: `${appUrl}/dashboard/wallet?paystack_ref=${encodeURIComponent(reference)}`,
      metadata: {
        user_id: session.userId,
        wallet_id: wallet.id,
        net_amount_kobo: amountKobo,
        fee_kobo: feeKobo,
      },
    });

    return NextResponse.json(
      {
        reference: paystack.reference,
        authorizationUrl: paystack.authorization_url,
        accessCode: paystack.access_code,
        publicKey: process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY || "",
        amountKobo,
        feeKobo,
        totalPaidKobo,
      },
      { headers: rateLimitHeaders(rl) }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to initialize Paystack checkout",
      },
      { status: 502 }
    );
  }
}
