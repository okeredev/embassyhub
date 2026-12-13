import crypto from "crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { bankTransferSchema } from "@/lib/validation/schemas";
import { sanitizeFileName, validateUploadedFile } from "@/lib/validation/files";
import { checkRateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { nairaToKobo } from "@/lib/utils/currency";

export async function POST(request: NextRequest) {
  const session = await getCurrentSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = await checkRateLimit(`wallet:bank_transfer:${session.userId}`, 8, 600);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many transfer requests. Please wait a few minutes." },
      { status: 429, headers: rateLimitHeaders(rl) }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form data" }, { status: 400 });
  }

  const parsed = bankTransferSchema.safeParse({
    amountNaira: formData.get("amountNaira"),
    bankAccountLabel: formData.get("bankAccountLabel"),
    senderName: formData.get("senderName"),
    senderBank: formData.get("senderBank"),
    reference: formData.get("reference") || undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid transfer details" },
      { status: 400 }
    );
  }

  const proofFile = formData.get("proof");
  if (!(proofFile instanceof File)) {
    return NextResponse.json(
      { error: "Please attach a transfer receipt or screenshot." },
      { status: 400 }
    );
  }

  const fileCheck = validateUploadedFile({
    name: proofFile.name,
    type: proofFile.type,
    size: proofFile.size,
  });
  if (!fileCheck.valid) {
    return NextResponse.json({ error: fileCheck.error }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const { data: wallet } = await admin
    .from("wallets")
    .select("id")
    .eq("user_id", session.userId)
    .single();

  if (!wallet) {
    return NextResponse.json({ error: "Wallet not found" }, { status: 404 });
  }

  const safeName = sanitizeFileName(proofFile.name);
  const storagePath = `${session.userId}/${Date.now()}-${safeName}`;
  const buffer = Buffer.from(await proofFile.arrayBuffer());

  const { error: uploadError } = await admin.storage
    .from("funding-proofs")
    .upload(storagePath, buffer, {
      contentType: proofFile.type,
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json(
      { error: "Failed to upload payment proof: " + uploadError.message },
      { status: 500 }
    );
  }

  const amountKobo = nairaToKobo(parsed.data.amountNaira);
  const reference =
    parsed.data.reference ||
    `BT-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

  const { data: created, error: insertError } = await admin
    .from("funding_requests")
    .insert({
      user_id: session.userId,
      wallet_id: wallet.id,
      method: "bank_transfer",
      amount_kobo: amountKobo,
      fee_kobo: 0,
      total_paid_kobo: amountKobo,
      reference,
      bank_account_label: parsed.data.bankAccountLabel,
      sender_name: parsed.data.senderName,
      sender_bank: parsed.data.senderBank,
      proof_file_path: storagePath,
      status: "pending",
    })
    .select("*")
    .single();

  if (insertError) {
    return NextResponse.json(
      { error: insertError.message || "Could not submit bank transfer" },
      { status: 400 }
    );
  }

  return NextResponse.json(
    { success: true, fundingRequest: created },
    { status: 201, headers: rateLimitHeaders(rl) }
  );
}
