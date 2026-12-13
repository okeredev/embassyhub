export function buildOpenApiSpec(baseUrl: string) {
  const brandName = process.env.NEXT_PUBLIC_BRAND_NAME || "EmbassyHub";

  return {
    openapi: "3.1.0",
    info: {
      title: `${brandName} Reseller API`,
      version: "1.0.0",
      description:
        "Programmatic Nigerian Digital Services & VTU Reseller API. Authenticate using Bearer live (sk_live_*) or sandbox (sk_test_*) API keys.",
    },
    servers: [
      {
        url: `${baseUrl}/api/v1`,
        description: "Version 1 Reseller API",
      },
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "API Key (sk_live_* or sk_test_*)",
        },
      },
      schemas: {
        ErrorEnvelope: {
          type: "object",
          properties: {
            success: { type: "boolean", example: false },
            data: { type: "null" },
            error: {
              type: "object",
              properties: {
                code: {
                  type: "string",
                  enum: [
                    "INSUFFICIENT_BALANCE",
                    "SERVICE_UNAVAILABLE",
                    "INVALID_FIELDS",
                    "DUPLICATE_REFERENCE",
                    "RATE_LIMITED",
                    "UNAUTHORIZED",
                    "FORBIDDEN",
                    "NOT_FOUND",
                  ],
                },
                message: { type: "string" },
              },
            },
          },
        },
      },
    },
    security: [{ BearerAuth: [] }],
    paths: {
      "/balance": {
        get: {
          summary: "Get wallet balance",
          tags: ["Wallet"],
          description: "Requires scope `wallet:read`. Returns wallet balance in kobo and Naira.",
          responses: {
            "200": { description: "Wallet balance returned" },
            "401": { description: "Unauthorized" },
          },
        },
      },
      "/services": {
        get: {
          summary: "List service catalogue",
          tags: ["Catalogue"],
          description:
            "Requires scope `services:read`. Returns services with caller-tier pricing, availability, and required form fields/documents.",
          parameters: [
            {
              name: "category",
              in: "query",
              required: false,
              schema: { type: "string" },
            },
          ],
          responses: {
            "200": { description: "Service catalogue list" },
          },
        },
      },
      "/services/{slug}": {
        get: {
          summary: "Get single service schema",
          tags: ["Catalogue"],
          parameters: [
            {
              name: "slug",
              in: "path",
              required: true,
              schema: { type: "string" },
            },
          ],
          responses: {
            "200": { description: "Service details and form_schema" },
            "404": { description: "Service not found" },
          },
        },
      },
      "/data-plans": {
        get: {
          summary: "Get live data plans",
          tags: ["VTU Utilities"],
          parameters: [
            {
              name: "network",
              in: "query",
              required: false,
              schema: { type: "string", enum: ["mtn", "airtel", "glo", "9mobile"] },
            },
          ],
          responses: {
            "200": { description: "List of data plans with reseller prices" },
          },
        },
      },
      "/verify/meter": {
        post: {
          summary: "Verify electricity meter number",
          tags: ["VTU Utilities"],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["disco", "meter_number", "meter_type"],
                  properties: {
                    disco: { type: "string", example: "ikeja-electric" },
                    meter_number: { type: "string", example: "45012345678" },
                    meter_type: { type: "string", enum: ["prepaid", "postpaid"] },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Customer verification details" },
          },
        },
      },
      "/verify/smartcard": {
        post: {
          summary: "Verify Cable TV smartcard / IUC",
          tags: ["VTU Utilities"],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["provider", "smartcard_number"],
                  properties: {
                    provider: { type: "string", enum: ["dstv", "gotv", "startimes"] },
                    smartcard_number: { type: "string", example: "7012345678" },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Customer verification details" },
          },
        },
      },
      "/orders": {
        post: {
          summary: "Place an order (idempotent)",
          tags: ["Orders"],
          description:
            "Requires scope `orders:write` and `Idempotency-Key` header. Repeated keys return the original order and never charge twice.",
          parameters: [
            {
              name: "Idempotency-Key",
              in: "header",
              required: true,
              schema: { type: "string" },
            },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["service_slug", "form_fields", "reference"],
                  properties: {
                    service_slug: { type: "string", example: "waec-result-checker-pin" },
                    quantity: { type: "integer", default: 1 },
                    reference: { type: "string", example: "MYAPP-ORD-1001" },
                    form_fields: { type: "object", example: { candidate_name: "Ada Obi" } },
                    documents: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          document_label: { type: "string" },
                          file_name: { type: "string" },
                          mime_type: { type: "string" },
                          content_base64: { type: "string" },
                          url: { type: "string" },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          responses: {
            "201": { description: "Order placed (and fulfilled immediately if automatic)" },
            "402": { description: "INSUFFICIENT_BALANCE" },
            "409": { description: "SERVICE_UNAVAILABLE or DUPLICATE_REFERENCE" },
          },
        },
        get: {
          summary: "List orders or look up by reference",
          tags: ["Orders"],
          parameters: [
            { name: "reference", in: "query", schema: { type: "string" } },
            { name: "status", in: "query", schema: { type: "string" } },
            { name: "page", in: "query", schema: { type: "integer" } },
            { name: "limit", in: "query", schema: { type: "integer" } },
          ],
          responses: {
            "200": { description: "Paginated orders or single order by reference" },
          },
        },
      },
      "/orders/{id}": {
        get: {
          summary: "Get order details, PINs & signed result files",
          tags: ["Orders"],
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: {
            "200": { description: "Order details, status timeline, and download URLs" },
          },
        },
      },
      "/orders/{id}/sandbox-trigger": {
        post: {
          summary: "Trigger sandbox order status & webhook",
          tags: ["Sandbox"],
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string" } },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["status"],
                  properties: {
                    status: {
                      type: "string",
                      enum: ["processing", "completed", "failed", "refunded"],
                    },
                    note: { type: "string" },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Sandbox status updated and webhook emitted" },
          },
        },
      },
      "/transactions": {
        get: {
          summary: "List paginated wallet ledger transactions",
          tags: ["Wallet"],
          parameters: [
            { name: "page", in: "query", schema: { type: "integer" } },
            { name: "limit", in: "query", schema: { type: "integer" } },
          ],
          responses: {
            "200": { description: "Paginated wallet ledger" },
          },
        },
      },
      "/webhooks": {
        get: {
          summary: "List webhook endpoints",
          tags: ["Webhooks"],
          responses: { "200": { description: "List of webhook endpoints" } },
        },
        post: {
          summary: "Create webhook endpoint",
          tags: ["Webhooks"],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["url"],
                  properties: {
                    url: { type: "string", example: "https://example.com/webhooks/embassy" },
                    events: {
                      type: "array",
                      items: { type: "string" },
                    },
                  },
                },
              },
            },
          },
          responses: {
            "201": { description: "Endpoint created with one-time signing_secret" },
          },
        },
      },
      "/webhooks/{id}": {
        delete: {
          summary: "Delete webhook endpoint",
          tags: ["Webhooks"],
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: { "200": { description: "Webhook endpoint deleted" } },
        },
      },
    },
  };
}
