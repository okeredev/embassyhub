import crypto from "crypto";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { resolveServicePriceKobo } from "@/lib/pricing";
import { validateDynamicFormData } from "@/lib/validation/dynamic-form";
import { dispatchOrderStatusNotifications } from "@/lib/notifications/dispatcher";
import { emitWebhookEvent, statusToWebhookEvent } from "@/lib/api-v1/webhooks-hook";
import { getVtuProvider } from "@/lib/vtu";
import type { VtuServiceType } from "@/lib/vtu/types";
import type {
  AgentTierRecord,
  OrderSource,
  OrderStatus,
  RequiredDocumentSpec,
  ServiceFieldSchema,
  ServiceRecord,
  UserRole,
  VtuPolicySetting,
} from "@/types";
import type { Database, Json } from "@/lib/supabase/database.types";

export class OrderDomainError extends Error {
  constructor(
    public readonly code:
      | "SERVICE_NOT_FOUND"
      | "SERVICE_UNAVAILABLE"
      | "INVALID_FIELDS"
      | "INSUFFICIENT_BALANCE"
      | "DUPLICATE_REFERENCE"
      | "ORDER_ERROR",
    message: string,
    public readonly statusCode: number = 400,
    public readonly details?: Record<string, string>
  ) {
    super(message);
  }
}

export function generateOrderNumber(): string {
  const d = new Date();
  const datePart = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, "0")}${String(d.getUTCDate()).padStart(2, "0")}`;
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `EMB-${datePart}-${rand}`;
}

export interface PlaceOrderInput {
  userId: string;
  serviceSlug: string;
  formData: Record<string, unknown>;
  quantity?: number;
  source: OrderSource;
  apiClientId?: string | null;
  apiPriceTier?: "customer" | "agent" | "custom" | null;
  apiCustomDiscountPercent?: number | null;
  clientReference?: string | null;
  isSandbox?: boolean;
  uploadedFiles?: Array<{
    documentLabel: string;
    fileName: string;
    mimeType: string;
    fileSizeBytes: number;
    storageBucket: string;
    storagePath: string;
  }>;
  skipRequiredDocumentCheck?: boolean;
}

export async function placeOrder(input: PlaceOrderInput) {
  const admin = createAdminSupabaseClient();
  const quantity = Math.max(1, Math.min(20, Math.round(input.quantity ?? 1)));
  const isSandbox = Boolean(input.isSandbox);

  // 1. Load Service
  const { data: rawService, error: svcErr } = await admin
    .from("services")
    .select("*")
    .eq("slug", input.serviceSlug)
    .maybeSingle();

  if (svcErr || !rawService) {
    throw new OrderDomainError("SERVICE_NOT_FOUND", "Service not found", 404);
  }

  const service: ServiceRecord = {
    ...(rawService as unknown as ServiceRecord),
    form_schema: Array.isArray(rawService.form_schema)
      ? (rawService.form_schema as unknown as ServiceFieldSchema[])
      : [],
    required_documents: Array.isArray(rawService.required_documents)
      ? (rawService.required_documents as unknown as RequiredDocumentSpec[])
      : [],
  };

  if (!service.is_available) {
    throw new OrderDomainError(
      "SERVICE_UNAVAILABLE",
      `${service.name} is currently unavailable`,
      409
    );
  }

  // 2. Duplicate reference check
  if (input.clientReference) {
    const { data: existingRef } = await admin
      .from("orders")
      .select("*")
      .eq("user_id", input.userId)
      .eq("client_reference", input.clientReference)
      .maybeSingle();

    if (existingRef) {
      throw new OrderDomainError(
        "DUPLICATE_REFERENCE",
        `Duplicate order reference: ${input.clientReference}`,
        409
      );
    }
  }

  // 3. Validate dynamic form schema
  const validation = validateDynamicFormData(service.form_schema, input.formData);
  if (!validation.valid) {
    throw new OrderDomainError(
      "INVALID_FIELDS",
      Object.values(validation.errors)[0] || "Invalid service fields",
      400,
      validation.errors
    );
  }

  // Check required documents for manual services
  if (!input.skipRequiredDocumentCheck && service.required_documents.length > 0) {
    const uploadedLabels = new Set(
      (input.uploadedFiles || []).map((f) => f.documentLabel)
    );
    for (const reqDoc of service.required_documents) {
      if (reqDoc.required && !uploadedLabels.has(reqDoc.key) && !uploadedLabels.has(reqDoc.label)) {
        throw new OrderDomainError(
          "INVALID_FIELDS",
          `Required document missing: ${reqDoc.label}`,
          400,
          { [reqDoc.key]: `${reqDoc.label} is required` }
        );
      }
    }
  }

  // 4. Load User Profile & Agent Tier for server-side price computation
  const { data: profile } = await admin
    .from("profiles")
    .select("role, agent_tier_id")
    .eq("id", input.userId)
    .single();

  let agentTier: AgentTierRecord | null = null;
  if (profile?.agent_tier_id) {
    const { data: tier } = await admin
      .from("agent_tiers")
      .select("*")
      .eq("id", profile.agent_tier_id)
      .maybeSingle();
    agentTier = (tier as AgentTierRecord | null) ?? null;
  }

  // 5. Compute Authoritative Unit & Cost Prices in Kobo
  const baseResolved = resolveServicePriceKobo({
    service,
    role: (profile?.role as UserRole) || "customer",
    agentTier,
    apiPriceTier: input.apiPriceTier ?? null,
    apiCustomDiscountPercent: input.apiCustomDiscountPercent ?? null,
  });

  let unitPriceKobo = baseResolved.unitPriceKobo;
  let costPriceKobo = service.cost_price_kobo;
  const vtuProvider = await getVtuProvider(isSandbox);

  if (service.fulfilment_type === "automatic" && service.vtu_service_type) {
    const vType = service.vtu_service_type as VtuServiceType;
    if (vType === "airtime" || vType === "electricity") {
      const amtNgn = Number(validation.sanitizedData.amount_ngn);
      const minNgn = vType === "airtime" ? 50 : 500;
      const maxNgn = vType === "airtime" ? 50000 : 500000;
      if (!Number.isFinite(amtNgn) || amtNgn < minNgn || amtNgn > maxNgn) {
        throw new OrderDomainError(
          "INVALID_FIELDS",
          `Amount must be between ₦${minNgn} and ₦${maxNgn.toLocaleString("en-NG")}`,
          400
        );
      }
      const faceKobo = Math.round(amtNgn * 100);
      const customerRatio =
        service.customer_price_kobo > 0
          ? baseResolved.unitPriceKobo / service.customer_price_kobo
          : 1;
      const costRatio =
        service.customer_price_kobo > 0
          ? service.cost_price_kobo / service.customer_price_kobo
          : 1;
      unitPriceKobo = Math.round(faceKobo * customerRatio);
      costPriceKobo = Math.round(faceKobo * costRatio);
    } else if (vType === "data") {
      const network = String(validation.sanitizedData.network || "");
      const planCode = String(validation.sanitizedData.plan_code || "");
      const plans = await vtuProvider.getDataPlans(network);
      const plan = plans.find((p) => p.code === planCode);
      if (!plan) {
        throw new OrderDomainError(
          "INVALID_FIELDS",
          "Selected data plan is unavailable or invalid",
          400
        );
      }
      const dynamicResolved = resolveServicePriceKobo({
        service: {
          customer_price_kobo: plan.priceKobo,
          agent_price_kobo: plan.agentPriceKobo,
          cost_price_kobo: plan.costPriceKobo,
        },
        role: (profile?.role as UserRole) || "customer",
        agentTier,
        apiPriceTier: input.apiPriceTier ?? null,
        apiCustomDiscountPercent: input.apiCustomDiscountPercent ?? null,
      });
      unitPriceKobo = dynamicResolved.unitPriceKobo;
      costPriceKobo = plan.costPriceKobo;
    } else if (vType === "cable") {
      const provider = String(validation.sanitizedData.provider || "");
      const bouquetCode = String(validation.sanitizedData.bouquet_code || "");
      const bouquets = await vtuProvider.getCableBouquets(provider);
      const bouquet = bouquets.find((b) => b.code === bouquetCode);
      if (!bouquet) {
        throw new OrderDomainError(
          "INVALID_FIELDS",
          "Selected cable bouquet is unavailable or invalid",
          400
        );
      }
      const dynamicResolved = resolveServicePriceKobo({
        service: {
          customer_price_kobo: bouquet.priceKobo,
          agent_price_kobo: bouquet.agentPriceKobo,
          cost_price_kobo: bouquet.costPriceKobo,
        },
        role: (profile?.role as UserRole) || "customer",
        agentTier,
        apiPriceTier: input.apiPriceTier ?? null,
        apiCustomDiscountPercent: input.apiCustomDiscountPercent ?? null,
      });
      unitPriceKobo = dynamicResolved.unitPriceKobo;
      costPriceKobo = bouquet.costPriceKobo;
    }
  }

  // 6. Debit wallet and create order atomically in Postgres
  const orderNumber = generateOrderNumber();
  const txReference = `ord_${orderNumber}_${crypto.randomBytes(2).toString("hex")}`;

  const { data: createdRpc, error: rpcErr } = await admin.rpc(
    "debit_wallet_and_create_order",
    {
      p_user_id: input.userId,
      p_service_id: service.id,
      p_order_number: orderNumber,
      p_source: input.source,
      p_api_client_id: input.apiClientId ?? null,
      p_client_reference: input.clientReference ?? null,
      p_is_sandbox: isSandbox,
      p_fulfilment_type: service.fulfilment_type,
      p_unit_price_kobo: unitPriceKobo,
      p_cost_price_kobo: costPriceKobo,
      p_quantity: quantity,
      p_form_data: validation.sanitizedData as Json,
      p_tx_reference: txReference,
      p_description: `${service.name} (${orderNumber})`,
    }
  );

  if (rpcErr || !createdRpc) {
    const msg = rpcErr?.message || "Order placement failed";
    if (msg.includes("INSUFFICIENT_BALANCE")) {
      throw new OrderDomainError(
        "INSUFFICIENT_BALANCE",
        "Insufficient wallet balance for this service",
        402
      );
    }
    throw new OrderDomainError("ORDER_ERROR", msg, 500);
  }

  const created = createdRpc as {
    order_id: string;
    order_number: string;
    total_amount_kobo: number;
    balance_after_kobo: number;
  };

  if (input.apiClientId && !isSandbox) {
    await emitWebhookEvent({
      apiClientId: input.apiClientId,
      orderId: created.order_id,
      eventType: "wallet.debited",
      payload: {
        order_id: created.order_id,
        order_number: created.order_number,
        amount_kobo: created.total_amount_kobo,
        balance_after_kobo: created.balance_after_kobo,
      },
    });
  }

  // 7. Save uploaded document metadata
  if (input.uploadedFiles && input.uploadedFiles.length > 0) {
    await admin.from("order_files").insert(
      input.uploadedFiles.map((f) => ({
        order_id: created.order_id,
        uploaded_by: input.userId,
        file_kind: "customer_document" as const,
        document_label: f.documentLabel,
        file_name: f.fileName,
        mime_type: f.mimeType,
        file_size_bytes: f.fileSizeBytes,
        storage_bucket: f.storageBucket,
        storage_path: f.storagePath,
      }))
    );
  }

  // 8. Fulfil based on fulfilment_type
  if (service.fulfilment_type === "manual") {
    await dispatchOrderStatusNotifications({
      orderId: created.order_id,
      userId: input.userId,
      orderNumber: created.order_number,
      serviceName: service.name,
      status: "submitted",
      amountKobo: created.total_amount_kobo,
      isSandbox,
    });
  } else {
    // Automatic VTU fulfilment
    await executeAutomaticVtuFulfilment({
      orderId: created.order_id,
      orderNumber: created.order_number,
      userId: input.userId,
      apiClientId: input.apiClientId ?? null,
      service,
      formData: validation.sanitizedData,
      quantity,
      totalAmountKobo: created.total_amount_kobo,
      isSandbox,
    });
  }

  const { data: finalOrder } = await admin
    .from("orders")
    .select("*")
    .eq("id", created.order_id)
    .single();

  return finalOrder;
}

async function executeAutomaticVtuFulfilment(params: {
  orderId: string;
  orderNumber: string;
  userId: string;
  apiClientId: string | null;
  service: ServiceRecord;
  formData: Record<string, string | number>;
  quantity: number;
  totalAmountKobo: number;
  isSandbox: boolean;
}) {
  const admin = createAdminSupabaseClient();
  const requestId = `${params.orderNumber}-${Date.now()}`;
  const provider = await getVtuProvider(params.isSandbox);
  const serviceType = (params.service.vtu_service_type || "exam_pin") as VtuServiceType;
  const providerCode = params.service.vtu_provider_code || params.service.slug;

  // Mark processing
  await admin
    .from("orders")
    .update({ status: "processing" })
    .eq("id", params.orderId);
  await admin.from("order_status_history").insert({
    order_id: params.orderId,
    from_status: "submitted",
    to_status: "processing",
    note: `Calling ${provider.name} VTU provider`,
  });

  const { data: vtuRow } = await admin
    .from("vtu_transactions")
    .insert({
      order_id: params.orderId,
      provider: provider.name,
      request_id: requestId,
      service_type: serviceType,
      request_payload: {
        providerCode,
        quantity: params.quantity,
        amountKobo: params.totalAmountKobo,
        formData: params.formData,
      } as Json,
      status: "pending",
    })
    .select("id")
    .single();

  const result = await provider.fulfil({
    requestId,
    serviceType,
    providerCode,
    quantity: params.quantity,
    amountKobo: params.totalAmountKobo,
    formData: params.formData,
  });

  if (result.success) {
    if (vtuRow) {
      await admin
        .from("vtu_transactions")
        .update({
          status: "success",
          provider_reference: result.providerReference ?? null,
          response_payload: (result.rawResponse || result.deliveryData || {}) as Json,
        })
        .eq("id", vtuRow.id);
    }

    await admin
      .from("orders")
      .update({
        status: "completed",
        delivery_data: (result.deliveryData || {}) as Json,
        completed_at: new Date().toISOString(),
      })
      .eq("id", params.orderId);

    await admin.from("order_status_history").insert({
      order_id: params.orderId,
      from_status: "processing",
      to_status: "completed",
      note: result.deliverySummary || "Delivered automatically",
    });

    await dispatchOrderStatusNotifications({
      orderId: params.orderId,
      userId: params.userId,
      orderNumber: params.orderNumber,
      serviceName: params.service.name,
      status: "completed",
      amountKobo: params.totalAmountKobo,
      deliverySummary: result.deliverySummary || null,
      isSandbox: params.isSandbox,
    });

    await emitWebhookEvent({
      apiClientId: params.apiClientId,
      orderId: params.orderId,
      eventType: "order.completed",
      payload: {
        order_id: params.orderId,
        order_number: params.orderNumber,
        status: "completed",
        delivery_data: result.deliveryData || {},
      },
    });
    return;
  }

  // Handle VTU failure: check policy (refund vs route_to_manual)
  if (vtuRow) {
    await admin
      .from("vtu_transactions")
      .update({
        status: "failed",
        error_message: result.errorMessage || "VTU vend failed",
        response_payload: (result.rawResponse || {}) as Json,
      })
      .eq("id", vtuRow.id);
  }

  const { data: policyRow } = await admin
    .from("settings")
    .select("value")
    .eq("key", "vtu_policy")
    .maybeSingle();

  const policy = (policyRow?.value as VtuPolicySetting | null) || {
    active_provider: "sandbox",
    on_failure: "refund",
    sandbox_mode: true,
  };

  if (
    policy.on_failure === "route_to_manual" &&
    params.service.allow_manual_fallback
  ) {
    await admin
      .from("orders")
      .update({
        fulfilment_type: "manual",
        status: "submitted",
        staff_notes: `Routed from failed VTU attempt: ${result.errorMessage || "Provider error"}`,
      })
      .eq("id", params.orderId);

    await admin.from("order_status_history").insert({
      order_id: params.orderId,
      from_status: "processing",
      to_status: "submitted",
      note: "Automatic delivery unavailable; routed to manual staff processing",
    });

    await dispatchOrderStatusNotifications({
      orderId: params.orderId,
      userId: params.userId,
      orderNumber: params.orderNumber,
      serviceName: params.service.name,
      status: "submitted",
      amountKobo: params.totalAmountKobo,
      isSandbox: params.isSandbox,
    });
    return;
  }

  // Auto-refund
  const reason = result.errorMessage || "Instant provider delivery failed";
  await admin.rpc("refund_order_to_wallet", {
    p_order_id: params.orderId,
    p_reason: reason,
    p_actor_id: null,
    p_allow_completed: false,
  });

  if (vtuRow) {
    await admin
      .from("vtu_transactions")
      .update({ status: "reversed" })
      .eq("id", vtuRow.id);
  }

  await dispatchOrderStatusNotifications({
    orderId: params.orderId,
    userId: params.userId,
    orderNumber: params.orderNumber,
    serviceName: params.service.name,
    status: "refunded",
    amountKobo: params.totalAmountKobo,
    reason,
    isSandbox: params.isSandbox,
  });

  await emitWebhookEvent({
    apiClientId: params.apiClientId,
    orderId: params.orderId,
    eventType: "order.refunded",
    payload: {
      order_id: params.orderId,
      order_number: params.orderNumber,
      status: "refunded",
      reason,
      amount_kobo: params.totalAmountKobo,
    },
  });
}

export async function transitionManualOrderStatus(params: {
  orderId: string;
  actorId: string;
  newStatus: OrderStatus;
  note?: string;
  staffNotes?: string;
  deliveryData?: Record<string, unknown>;
  assignToActor?: boolean;
}) {
  const admin = createAdminSupabaseClient();

  const { data: order, error } = await admin
    .from("orders")
    .select("*, services(name)")
    .eq("id", params.orderId)
    .single();

  if (error || !order) {
    throw new Error("Order not found");
  }

  const serviceName =
    (order.services as unknown as { name?: string } | null)?.name || "Service";

  if (params.newStatus === "failed" || params.newStatus === "refunded") {
    const reason = params.note || "Order rejected / failed by staff";
    await admin.rpc("refund_order_to_wallet", {
      p_order_id: order.id,
      p_reason: reason,
      p_actor_id: params.actorId,
      p_allow_completed: false,
    });

    if (params.staffNotes !== undefined) {
      await admin
        .from("orders")
        .update({ staff_notes: params.staffNotes })
        .eq("id", order.id);
    }

    await dispatchOrderStatusNotifications({
      orderId: order.id,
      userId: order.user_id,
      orderNumber: order.order_number,
      serviceName,
      status: "refunded",
      amountKobo: order.total_amount_kobo,
      reason,
      isSandbox: order.is_sandbox,
    });

    await emitWebhookEvent({
      apiClientId: order.api_client_id,
      orderId: order.id,
      eventType: "order.refunded",
      payload: {
        order_id: order.id,
        order_number: order.order_number,
        status: "refunded",
        reason,
      },
    });
    return;
  }

  const updatePatch: Database["public"]["Tables"]["orders"]["Update"] = {
    status: params.newStatus,
  };
  if (params.assignToActor) {
    updatePatch.assigned_staff_id = params.actorId;
  }
  if (params.staffNotes !== undefined) {
    updatePatch.staff_notes = params.staffNotes;
  }
  if (params.deliveryData) {
    updatePatch.delivery_data = {
      ...((order.delivery_data as Record<string, unknown>) || {}),
      ...params.deliveryData,
    } as Json;
  }
  if (params.newStatus === "completed") {
    updatePatch.completed_at = new Date().toISOString();
  }

  await admin.from("orders").update(updatePatch).eq("id", order.id);
  await admin.from("order_status_history").insert({
    order_id: order.id,
    from_status: order.status,
    to_status: params.newStatus,
    note: params.note || `Status updated to ${params.newStatus}`,
    changed_by: params.actorId,
  });

  await dispatchOrderStatusNotifications({
    orderId: order.id,
    userId: order.user_id,
    orderNumber: order.order_number,
    serviceName,
    status: params.newStatus,
    amountKobo: order.total_amount_kobo,
    deliverySummary: params.note || null,
    isSandbox: order.is_sandbox,
  });

  const whEvent = statusToWebhookEvent(params.newStatus);
  if (whEvent) {
    await emitWebhookEvent({
      apiClientId: order.api_client_id,
      orderId: order.id,
      eventType: whEvent,
      payload: {
        order_id: order.id,
        order_number: order.order_number,
        status: params.newStatus,
        note: params.note || null,
      },
    });
  }
}
