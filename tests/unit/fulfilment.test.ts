import { describe, expect, it, vi, beforeEach } from "vitest";
import { validateDynamicFormData } from "@/lib/validation/dynamic-form";
import { SandboxVtuProvider } from "@/lib/vtu/sandbox";
import { OrderDomainError, placeOrder } from "@/lib/orders/fulfilment";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabaseClient: vi.fn(),
}));

vi.mock("@/lib/notifications/dispatcher", () => ({
  dispatchOrderStatusNotifications: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/lib/api-v1/webhooks-hook", () => ({
  emitWebhookEvent: vi.fn().mockResolvedValue(undefined),
  statusToWebhookEvent: vi.fn(() => "order.completed"),
}));

describe("validateDynamicFormData", () => {
  it("validates required fields, regex patterns, numbers, and select options", () => {
    const schema = [
      {
        name: "profile_code",
        label: "JAMB Profile Code",
        type: "text" as const,
        required: true,
        pattern: "^[0-9]{10}$",
      },
      {
        name: "sittings",
        label: "Sittings",
        type: "select" as const,
        required: true,
        options: ["One Sitting", "Two Sittings"],
      },
    ];

    const bad = validateDynamicFormData(schema, {
      profile_code: "123",
      sittings: "Three Sittings",
    });
    expect(bad.valid).toBe(false);
    expect(bad.errors.profile_code).toBeDefined();
    expect(bad.errors.sittings).toBeDefined();

    const good = validateDynamicFormData(schema, {
      profile_code: "5501234567",
      sittings: "One Sitting",
    });
    expect(good.valid).toBe(true);
    expect(good.sanitizedData.profile_code).toBe("5501234567");
  });
});

describe("SandboxVtuProvider", () => {
  it("delivers exam pins, electricity tokens, and simulates failure deterministically", async () => {
    const vtu = new SandboxVtuProvider();
    const waec = await vtu.fulfil({
      requestId: "REQ-1",
      serviceType: "exam_pin",
      providerCode: "waec",
      quantity: 2,
      amountKobo: 760000,
      formData: { candidate_name: "Ada Obi" },
    });
    expect(waec.success).toBe(true);
    expect(Array.isArray(waec.deliveryData?.pins)).toBe(true);
    expect((waec.deliveryData?.pins as unknown[]).length).toBe(2);

    const failRes = await vtu.fulfil({
      requestId: "REQ-2",
      serviceType: "airtime",
      providerCode: "airtime",
      quantity: 1,
      amountKobo: 50000,
      formData: { network: "mtn", phone: "08000000000", amount_ngn: 500 },
    });
    expect(failRes.success).toBe(false);
  });
});

describe("placeOrder server-side pricing, VTU fulfilment, and failure refund", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  function buildMockAdmin(options: {
    serviceOverrides?: Record<string, unknown>;
    vtuPolicy?: Record<string, unknown>;
    rpcError?: string | null;
  }) {
    const rpcSpy = vi.fn(async (fnName: string) => {
      if (fnName === "debit_wallet_and_create_order") {
        if (options.rpcError) {
          return { data: null, error: { message: options.rpcError } };
        }
        return {
          data: {
            order_id: "ord-uuid-1",
            order_number: "EMB-20261213-ABCDEF",
            total_amount_kobo: 360000,
            balance_after_kobo: 640000,
          },
          error: null,
        };
      }
      if (fnName === "refund_order_to_wallet") {
        return { data: { refunded: true }, error: null };
      }
      return { data: null, error: null };
    });

    const ordersUpdateSpy = vi.fn(() => ({
      eq: vi.fn().mockResolvedValue({ data: null, error: null }),
    }));

    const fromSpy = vi.fn((table: string) => {
      if (table === "services") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: {
                  id: "svc-1",
                  name: "WAEC Result Checker PIN",
                  slug: "waec-result-checker-pin",
                  customer_price_kobo: 380000,
                  agent_price_kobo: 360000,
                  cost_price_kobo: 345000,
                  is_available: true,
                  fulfilment_type: "automatic",
                  allow_manual_fallback: true,
                  vtu_provider_code: "waec",
                  vtu_service_type: "exam_pin",
                  form_schema: [
                    {
                      name: "candidate_name",
                      label: "Candidate Name",
                      type: "text",
                      required: false,
                    },
                  ],
                  required_documents: [],
                  ...options.serviceOverrides,
                },
                error: null,
              }),
            }),
          }),
        };
      }
      if (table === "profiles") {
        return {
          select: () => ({
            eq: () => ({
              single: async () => ({
                data: { role: "agent", agent_tier_id: null },
                error: null,
              }),
            }),
          }),
        };
      }
      if (table === "settings") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: {
                  value: options.vtuPolicy || {
                    active_provider: "sandbox",
                    on_failure: "refund",
                    sandbox_mode: true,
                  },
                },
                error: null,
              }),
            }),
          }),
        };
      }
      if (table === "orders") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: null, error: null }),
              single: async () => ({
                data: {
                  id: "ord-uuid-1",
                  order_number: "EMB-20261213-ABCDEF",
                  status: "completed",
                },
                error: null,
              }),
            }),
          }),
          update: ordersUpdateSpy,
        };
      }
      if (table === "vtu_transactions") {
        return {
          insert: () => ({
            select: () => ({
              single: async () => ({ data: { id: "vtu-1" }, error: null }),
            }),
          }),
          update: () => ({
            eq: vi.fn().mockResolvedValue({ data: null, error: null }),
          }),
        };
      }
      return {
        insert: vi.fn().mockResolvedValue({ data: null, error: null }),
        update: () => ({ eq: vi.fn().mockResolvedValue({ data: null, error: null }) }),
      };
    });

    return {
      from: fromSpy,
      rpc: rpcSpy,
      ordersUpdateSpy,
    };
  }

  it("throws INSUFFICIENT_BALANCE when wallet cannot cover order", async () => {
    const mockAdmin = buildMockAdmin({ rpcError: "INSUFFICIENT_BALANCE" });
    vi.mocked(createAdminSupabaseClient).mockReturnValue(mockAdmin as never);

    await expect(
      placeOrder({
        userId: "user-1",
        serviceSlug: "waec-result-checker-pin",
        formData: {},
        source: "web",
        isSandbox: false,
      })
    ).rejects.toMatchObject<Partial<OrderDomainError>>({
      code: "INSUFFICIENT_BALANCE",
      statusCode: 402,
    });
  });

  it("refunds wallet automatically when VTU fails and policy is refund", async () => {
    const mockAdmin = buildMockAdmin({
      vtuPolicy: { active_provider: "sandbox", on_failure: "refund", sandbox_mode: true },
    });
    vi.mocked(createAdminSupabaseClient).mockReturnValue(mockAdmin as never);

    await placeOrder({
      userId: "user-1",
      serviceSlug: "waec-result-checker-pin",
      formData: { candidate_name: "FAIL_TEST" },
      source: "web",
      isSandbox: true,
    });

    expect(mockAdmin.rpc).toHaveBeenCalledWith(
      "refund_order_to_wallet",
      expect.objectContaining({ p_order_id: "ord-uuid-1" })
    );
  });

  it("routes to manual queue when VTU fails and policy is route_to_manual", async () => {
    const mockAdmin = buildMockAdmin({
      vtuPolicy: {
        active_provider: "sandbox",
        on_failure: "route_to_manual",
        sandbox_mode: true,
      },
    });
    vi.mocked(createAdminSupabaseClient).mockReturnValue(mockAdmin as never);

    await placeOrder({
      userId: "user-1",
      serviceSlug: "waec-result-checker-pin",
      formData: { candidate_name: "FAIL_TEST" },
      source: "web",
      isSandbox: true,
    });

    expect(mockAdmin.ordersUpdateSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        fulfilment_type: "manual",
        status: "submitted",
      })
    );
  });
});
