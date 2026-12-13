import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/env";
import { emitWebhookEvent } from "@/lib/api-v1/webhooks-hook";
import {
  DEFAULT_PAYSTACK_CONFIG,
  verifyPaystackTransaction,
} from "@/lib/payments/paystack";
import type {
  BankAccountSetting,
  PaystackConfigSetting,
  WalletTxCategory,
} from "@/types";
import type { Json } from "@/lib/supabase/database.types";

export async function getPaystackConfig(): Promise<PaystackConfigSetting> {
  if (!isSupabaseConfigured()) return DEFAULT_PAYSTACK_CONFIG;
  try {
    const admin = createAdminSupabaseClient();
    const { data } = await admin
      .from("settings")
      .select("value")
      .eq("key", "paystack_config")
      .single();

    if (data?.value && typeof data.value === "object") {
      return {
        ...DEFAULT_PAYSTACK_CONFIG,
        ...(data.value as Partial<PaystackConfigSetting>),
      };
    }
  } catch {
    // fallback
  }
  return DEFAULT_PAYSTACK_CONFIG;
}

export async function getBankAccountsConfig(): Promise<BankAccountSetting[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const admin = createAdminSupabaseClient();
    const { data } = await admin
      .from("settings")
      .select("value")
      .eq("key", "bank_accounts")
      .single();

    if (Array.isArray(data?.value)) {
      return (data.value as unknown as BankAccountSetting[]).filter(
        (b) => b.is_active !== false
      );
    }
  } catch {
    // fallback
  }
  return [];
}

export async function creditWalletAtomic(params: {
  userId: string;
  amountKobo: number;
  category: WalletTxCategory;
  reference: string;
  description: string;
  metadata?: Record<string, unknown>;
  actorId?: string | null;
  orderId?: string | null;
}) {
  const admin = createAdminSupabaseClient();
  const { data, error } = await admin.rpc("credit_wallet", {
    p_user_id: params.userId,
    p_amount_kobo: params.amountKobo,
    p_category: params.category,
    p_reference: params.reference,
    p_description: params.description,
    p_metadata: (params.metadata || {}) as Json,
    p_actor_id: params.actorId ?? null,
    p_order_id: params.orderId ?? null,
  });

  if (error) {
    throw new Error(error.message);
  }

  return data as {
    transaction_id: string;
    wallet_id: string;
    balance_before_kobo: number;
    balance_after_kobo: number;
    already_processed: boolean;
  };
}

export async function debitWalletAtomic(params: {
  userId: string;
  amountKobo: number;
  category: WalletTxCategory;
  reference: string;
  description: string;
  metadata?: Record<string, unknown>;
  actorId?: string | null;
  orderId?: string | null;
}) {
  const admin = createAdminSupabaseClient();
  const { data, error } = await admin.rpc("debit_wallet_direct", {
    p_user_id: params.userId,
    p_amount_kobo: params.amountKobo,
    p_category: params.category,
    p_reference: params.reference,
    p_description: params.description,
    p_metadata: (params.metadata || {}) as Json,
    p_actor_id: params.actorId ?? null,
    p_order_id: params.orderId ?? null,
  });

  if (error) {
    throw new Error(error.message);
  }

  return data as {
    transaction_id: string;
    wallet_id: string;
    balance_before_kobo: number;
    balance_after_kobo: number;
    already_processed: boolean;
  };
}

/**
 * Verifies a Paystack transaction against Paystack API and idempotently credits the wallet.
 */
export async function settlePaystackFunding(reference: string) {
  const admin = createAdminSupabaseClient();

  const { data: fundingReq, error: reqError } = await admin
    .from("funding_requests")
    .select("*")
    .eq("reference", reference)
    .single();

  if (reqError || !fundingReq) {
    throw new Error("Funding request not found for reference");
  }

  if (fundingReq.status === "completed" || fundingReq.status === "approved") {
    return {
      alreadySettled: true,
      amountKobo: fundingReq.amount_kobo,
      fundingRequestId: fundingReq.id,
      userId: fundingReq.user_id,
    };
  }

  const verified = await verifyPaystackTransaction(reference);

  if (verified.status !== "success") {
    await admin
      .from("funding_requests")
      .update({
        status: "failed",
        provider_payload: verified as unknown as Json,
      })
      .eq("id", fundingReq.id);
    throw new Error(`Paystack transaction status is ${verified.status}`);
  }

  if (
    verified.currency !== "NGN" ||
    Number(verified.amount) < Number(fundingReq.total_paid_kobo)
  ) {
    throw new Error("Paystack paid amount or currency mismatch");
  }

  const credit = await creditWalletAtomic({
    userId: fundingReq.user_id,
    amountKobo: fundingReq.amount_kobo,
    category: "paystack_funding",
    reference: `paystack_${reference}`,
    description: `Paystack wallet funding (${reference})`,
    metadata: {
      funding_request_id: fundingReq.id,
      paystack_id: verified.id,
      channel: verified.channel || "card",
      fee_kobo: fundingReq.fee_kobo,
    },
  });

  await admin
    .from("funding_requests")
    .update({
      status: "completed",
      provider_payload: verified as unknown as Json,
    })
    .eq("id", fundingReq.id);

  await admin.from("notifications").insert({
    user_id: fundingReq.user_id,
    channel: "in_app",
    event_type: "wallet.credited",
    title: "Wallet Funded",
    message: `Your wallet was credited with ₦${(fundingReq.amount_kobo / 100).toLocaleString("en-NG")} via Paystack.`,
    status: "sent",
  });

  if (!credit.already_processed) {
    const { data: apiClient } = await admin
      .from("api_clients")
      .select("id")
      .eq("user_id", fundingReq.user_id)
      .maybeSingle();

    if (apiClient) {
      await emitWebhookEvent({
        apiClientId: apiClient.id,
        eventType: "wallet.credited",
        payload: {
          reference,
          amount_kobo: fundingReq.amount_kobo,
          balance_after_kobo: credit.balance_after_kobo,
          method: "paystack",
        },
      });
    }
  }

  return {
    alreadySettled: credit.already_processed,
    amountKobo: fundingReq.amount_kobo,
    balanceAfterKobo: credit.balance_after_kobo,
    fundingRequestId: fundingReq.id,
    userId: fundingReq.user_id,
  };
}
