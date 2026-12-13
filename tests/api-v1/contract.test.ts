import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { generateApiKey, hashApiKey } from "@/lib/api-v1/keys";
import { buildOpenApiSpec } from "@/lib/api-v1/openapi";
import { GET as getBalance } from "@/app/api/v1/balance/route";
import { GET as getServices } from "@/app/api/v1/services/route";
import { POST as postOrder } from "@/app/api/v1/orders/route";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { checkRateLimit } from "@/lib/rate-limit";

vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabaseClient: vi.fn(),
}));

vi.mock("@/lib/rate-limit", async () => {
  const actual = await vi.importActual<typeof import("@/lib/rate-limit")>(
    "@/lib/rate-limit"
  );
  return {
    ...actual,
    checkRateLimit: vi.fn(async () => ({
      allowed: true,
      currentCount: 1,
      limit: 60,
      remaining: 59,
      resetEpoch: Math.floor(Date.now() / 1000) + 60,
    })),
  };
});

describe("Public Reseller API v1 Contract Tests", () => {
  const sandboxKey = generateApiKey("test");
  const liveKey = generateApiKey("live");

  beforeEach(() => {
    vi.clearAllMocks();
  });

  function setupApiMocks(options?: {
    storedIdem?: Record<string, unknown> | null;
    scopes?: string[];
    ipWhitelist?: string[];
  }) {
    const mockDb = {
      from: vi.fn((table: string) => {
        if (table === "api_keys") {
          return {
            select: () => ({
              eq: (_col: string, val: string) => ({
                maybeSingle: async () => {
                  const isSandbox = val === sandboxKey.keyHash;
                  const isLive = val === liveKey.keyHash;
                  if (!isSandbox && !isLive) return { data: null, error: null };
                  return {
                    data: {
                      id: isSandbox ? "key-sbx" : "key-live",
                      api_client_id: "client-1",
                      environment: isSandbox ? "test" : "live",
                      scopes: options?.scopes || [
                        "services:read",
                        "orders:write",
                        "wallet:read",
                        "webhooks:manage",
                      ],
                      ip_whitelist: options?.ipWhitelist || [],
                      is_active: true,
                      revoked_at: null,
                      api_clients: {
                        id: "client-1",
                        user_id: "user-1",
                        business_name: "Partner FinTech Ltd",
                        status: "approved",
                        price_tier: "agent",
                        custom_discount_percent: null,
                        rate_limit_per_minute: 60,
                        profiles: { is_suspended: false },
                      },
                    },
                    error: null,
                  };
                },
              }),
            }),
            update: () => ({
              eq: vi.fn().mockResolvedValue({ data: null, error: null }),
            }),
          };
        }
        if (table === "wallets") {
          return {
            select: () => ({
              eq: () => ({
                single: async () => ({
                  data: { balance_kobo: 500000, updated_at: "2026-12-13T00:00:00Z" },
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === "services") {
          return {
            select: () => ({
              order: async () => ({
                data: [
                  {
                    id: "svc-waec",
                    name: "WAEC Result Checker PIN",
                    slug: "waec-result-checker-pin",
                    short_description: "Instant WAEC PIN",
                    customer_price_kobo: 380000,
                    agent_price_kobo: 360000,
                    cost_price_kobo: 345000,
                    is_available: true,
                    fulfilment_type: "automatic",
                    form_schema: [],
                    required_documents: [],
                    estimated_time: "Instant",
                    service_categories: { name: "Exam PINs", slug: "exam-pins" },
                  },
                ],
                error: null,
              }),
            }),
          };
        }
        if (table === "idempotency_keys") {
          return {
            select: () => ({
              eq: () => ({
                eq: () => ({
                  maybeSingle: async () => ({
                    data: options?.storedIdem ?? null,
                    error: null,
                  }),
                }),
              }),
            }),
            insert: vi.fn().mockResolvedValue({ data: null, error: null }),
          };
        }
        return {
          insert: vi.fn().mockResolvedValue({ data: null, error: null }),
        };
      }),
    };
    vi.mocked(createAdminSupabaseClient).mockReturnValue(mockDb as never);
    return mockDb;
  }

  it("generates hashed sk_live_ and sk_test_ keys without storing plaintext", () => {
    expect(sandboxKey.rawKey.startsWith("sk_test_")).toBe(true);
    expect(liveKey.rawKey.startsWith("sk_live_")).toBe(true);
    expect(hashApiKey(liveKey.rawKey)).toBe(liveKey.keyHash);
  });

  it("rejects unauthenticated requests with standard UNAUTHORIZED envelope", async () => {
    setupApiMocks();
    const req = new NextRequest("http://localhost:3000/api/v1/balance");
    const res = await getBalance(req);
    const json = await res.json();

    expect(res.status).toBe(401);
    expect(json).toEqual({
      success: false,
      data: null,
      error: expect.objectContaining({ code: "UNAUTHORIZED" }),
    });
  });

  it("returns wallet balance and X-RateLimit-* headers for authenticated requests", async () => {
    setupApiMocks();
    const req = new NextRequest("http://localhost:3000/api/v1/balance", {
      headers: { Authorization: `Bearer ${liveKey.rawKey}` },
    });
    const res = await getBalance(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(res.headers.get("X-RateLimit-Limit")).toBe("60");
    expect(json.success).toBe(true);
    expect(json.data.balance_kobo).toBe(500000);
  });

  it("never exposes cost_price_kobo in GET /api/v1/services and applies API agent tier", async () => {
    setupApiMocks();
    const req = new NextRequest("http://localhost:3000/api/v1/services", {
      headers: { Authorization: `Bearer ${sandboxKey.rawKey}` },
    });
    const res = await getServices(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.services[0].price_kobo).toBe(360000);
    expect(json.data.services[0].cost_price_kobo).toBeUndefined();
  });

  it("enforces Idempotency-Key header on POST /api/v1/orders and replays identically", async () => {
    setupApiMocks();
    const reqNoIdem = new NextRequest("http://localhost:3000/api/v1/orders", {
      method: "POST",
      headers: { Authorization: `Bearer ${sandboxKey.rawKey}` },
      body: JSON.stringify({
        service_slug: "waec-result-checker-pin",
        reference: "REF-1",
      }),
    });
    const res1 = await postOrder(reqNoIdem);
    expect(res1.status).toBe(400);
    expect((await res1.json()).error.code).toBe("INVALID_FIELDS");

    const crypto = await import("crypto");
    const bodyText = JSON.stringify({
      service_slug: "waec-result-checker-pin",
      reference: "REF-1",
    });
    const reqHash = crypto.createHash("sha256").update(bodyText).digest("hex");

    setupApiMocks({
      storedIdem: {
        request_hash: reqHash,
        response_status: 201,
        response_body: {
          order: { id: "ord-cached", order_number: "EMB-CACHED-1", status: "completed" },
        },
      },
    });

    const reqReplay = new NextRequest("http://localhost:3000/api/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${sandboxKey.rawKey}`,
        "Idempotency-Key": "idem-key-123",
      },
      body: bodyText,
    });
    const res2 = await postOrder(reqReplay);
    const json2 = await res2.json();

    expect(res2.status).toBe(201);
    expect(res2.headers.get("X-Idempotent-Replay")).toBe("true");
    expect(json2.data.order.id).toBe("ord-cached");
  });

  it("enforces RATE_LIMITED response when rate limit is exceeded", async () => {
    setupApiMocks();
    vi.mocked(checkRateLimit).mockResolvedValueOnce({
      allowed: false,
      currentCount: 61,
      limit: 60,
      remaining: 0,
      resetEpoch: Math.floor(Date.now() / 1000) + 30,
    });

    const req = new NextRequest("http://localhost:3000/api/v1/balance", {
      headers: { Authorization: `Bearer ${liveKey.rawKey}` },
    });
    const res = await getBalance(req);
    const json = await res.json();

    expect(res.status).toBe(429);
    expect(json.error.code).toBe("RATE_LIMITED");
  });

  it("enforces IP whitelist and missing scopes with FORBIDDEN", async () => {
    setupApiMocks({ scopes: ["services:read"] });
    const reqScope = new NextRequest("http://localhost:3000/api/v1/balance", {
      headers: { Authorization: `Bearer ${liveKey.rawKey}` },
    });
    const resScope = await getBalance(reqScope);
    expect(resScope.status).toBe(403);
    expect((await resScope.json()).error.code).toBe("FORBIDDEN");

    setupApiMocks({ ipWhitelist: ["10.20.30.40"] });
    const reqIp = new NextRequest("http://localhost:3000/api/v1/balance", {
      headers: {
        Authorization: `Bearer ${liveKey.rawKey}`,
        "x-forwarded-for": "192.168.1.1",
      },
    });
    const resIp = await getBalance(reqIp);
    expect(resIp.status).toBe(403);
  });

  it("generates a complete OpenAPI 3.1 spec covering all required endpoints", () => {
    const spec = buildOpenApiSpec("https://embassyhub.ng");
    expect(spec.openapi).toBe("3.1.0");
    expect(Object.keys(spec.paths)).toEqual(
      expect.arrayContaining([
        "/balance",
        "/services",
        "/services/{slug}",
        "/data-plans",
        "/verify/meter",
        "/verify/smartcard",
        "/orders",
        "/orders/{id}",
        "/orders/{id}/sandbox-trigger",
        "/transactions",
        "/webhooks",
        "/webhooks/{id}",
      ])
    );
  });
});
