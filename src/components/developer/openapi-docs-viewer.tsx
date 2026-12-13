"use client";

import * as React from "react";
import { toast } from "sonner";
import { Copy, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface OpenApiSpec {
  info: { title: string; version: string; description: string };
  servers: Array<{ url: string; description: string }>;
  paths: Record<
    string,
    Record<
      string,
      {
        summary?: string;
        description?: string;
        tags?: string[];
      }
    >
  >;
}

export function OpenApiDocsViewer({
  spec,
  baseUrl,
}: {
  spec: OpenApiSpec;
  baseUrl: string;
}) {
  const apiUrl = `${baseUrl}/api/v1`;
  const [showSwagger, setShowSwagger] = React.useState(false);

  React.useEffect(() => {
    if (!showSwagger) return;
    const container = document.getElementById("swagger-ui-container");
    if (!container) return;

    const existingCss = document.getElementById("swagger-ui-css");
    if (!existingCss) {
      const link = document.createElement("link");
      link.id = "swagger-ui-css";
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/swagger-ui-dist@5/swagger-ui.css";
      document.head.appendChild(link);
    }

    const initSwagger = () => {
      const w = window as unknown as {
        SwaggerUIBundle?: (opts: Record<string, unknown>) => void;
      };
      if (w.SwaggerUIBundle) {
        w.SwaggerUIBundle({
          url: "/api/openapi.json",
          dom_id: "#swagger-ui-container",
          deepLinking: true,
        });
      }
    };

    const existingScript = document.getElementById("swagger-ui-js");
    if (existingScript) {
      initSwagger();
      return;
    }

    const script = document.createElement("script");
    script.id = "swagger-ui-js";
    script.src = "https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js";
    script.onload = initSwagger;
    document.body.appendChild(script);
  }, [showSwagger]);

  const codeSnippets = {
    curl: `curl -X POST "${apiUrl}/orders" \\
  -H "Authorization: Bearer sk_test_YOUR_KEY" \\
  -H "Idempotency-Key: idem-ord-1001" \\
  -H "Content-Type: application/json" \\
  -d '{
    "service_slug": "waec-result-checker-pin",
    "quantity": 1,
    "reference": "APP-ORD-1001",
    "form_fields": { "candidate_name": "Ada Obi" }
  }'`,
    javascript: `const res = await fetch("${apiUrl}/orders", {
  method: "POST",
  headers: {
    "Authorization": "Bearer sk_test_YOUR_KEY",
    "Idempotency-Key": "idem-ord-1001",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    service_slug: "waec-result-checker-pin",
    quantity: 1,
    reference: "APP-ORD-1001",
    form_fields: { candidate_name: "Ada Obi" },
  }),
});
const payload = await res.json();
console.log(payload);`,
    php: `<?php
$ch = curl_init("${apiUrl}/orders");
curl_setopt_array($ch, [
  CURLOPT_POST => true,
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_HTTPHEADER => [
    "Authorization: Bearer sk_test_YOUR_KEY",
    "Idempotency-Key: idem-ord-1001",
    "Content-Type: application/json"
  ],
  CURLOPT_POSTFIELDS => json_encode([
    "service_slug" => "waec-result-checker-pin",
    "quantity" => 1,
    "reference" => "APP-ORD-1001",
    "form_fields" => ["candidate_name" => "Ada Obi"]
  ])
]);
$response = curl_exec($ch);
echo $response;`,
    python: `import requests

res = requests.post(
    "${apiUrl}/orders",
    headers={
        "Authorization": "Bearer sk_test_YOUR_KEY",
        "Idempotency-Key": "idem-ord-1001",
    },
    json={
        "service_slug": "waec-result-checker-pin",
        "quantity": 1,
        "reference": "APP-ORD-1001",
        "form_fields": {"candidate_name": "Ada Obi"},
    },
)
print(res.json())`,
  };

  function copyCode(text: string) {
    navigator.clipboard?.writeText(text);
    toast.success("Copied example");
  }

  return (
    <div className="space-y-8">
      {/* Code Examples */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <CardTitle>Quickstart Examples</CardTitle>
              <CardDescription>
                Base URL: <code>{apiUrl}</code> • OpenAPI Spec:{" "}
                <a
                  href="/api/openapi.json"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary underline inline-flex items-center gap-1"
                >
                  /api/openapi.json <ExternalLink className="h-3 w-3" />
                </a>
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="curl">
            <TabsList>
              <TabsTrigger value="curl">cURL</TabsTrigger>
              <TabsTrigger value="javascript">JavaScript</TabsTrigger>
              <TabsTrigger value="php">PHP</TabsTrigger>
              <TabsTrigger value="python">Python</TabsTrigger>
            </TabsList>
            {(["curl", "javascript", "php", "python"] as const).map((lang) => (
              <TabsContent key={lang} value={lang}>
                <div className="relative rounded-xl bg-slate-950 text-slate-100 p-4 font-mono text-xs overflow-x-auto">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    className="absolute right-3 top-3"
                    onClick={() => copyCode(codeSnippets[lang])}
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </Button>
                  <pre className="pr-20">{codeSnippets[lang]}</pre>
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>

      {/* OpenAPI Generated Endpoints + Interactive Swagger UI */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle>OpenAPI 3.1 Endpoint Reference</CardTitle>
              <CardDescription>
                Every response uses the envelope{" "}
                <code>{`{ success, data, error: { code, message } }`}</code> and
                includes <code>X-RateLimit-*</code> headers.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowSwagger((v) => !v)}
            >
              {showSwagger ? "Show Compact Reference" : "Launch Swagger UI"}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {showSwagger ? (
            <div
              id="swagger-ui-container"
              className="rounded-xl bg-white p-2 text-slate-900 overflow-x-auto"
            />
          ) : (
            Object.entries(spec.paths).map(([path, methods]) =>
              Object.entries(methods).map(([method, meta]) => (
                <div
                  key={`${method}:${path}`}
                  className="rounded-xl border border-border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <Badge
                        variant={
                          method === "get"
                            ? "secondary"
                            : method === "post"
                              ? "default"
                              : "destructive"
                        }
                        className="uppercase font-mono"
                      >
                        {method}
                      </Badge>
                      <code className="text-sm font-bold">{path}</code>
                      {meta.tags?.[0] && (
                        <Badge variant="outline">{meta.tags[0]}</Badge>
                      )}
                    </div>
                    <div className="text-sm font-medium">{meta.summary}</div>
                    {meta.description && (
                      <p className="text-xs text-muted-foreground">
                        {meta.description}
                      </p>
                    )}
                  </div>
                </div>
              ))
            )
          )}
        </CardContent>
      </Card>

      {/* Webhook Signature Verification Guide */}
      <Card>
        <CardHeader>
          <CardTitle>Verifying Webhook Signatures (HMAC-SHA256)</CardTitle>
          <CardDescription>
            Every webhook includes <code>X-Timestamp</code> and{" "}
            <code>X-Signature: t=&lt;ts&gt;,v1=&lt;hmac&gt;</code>. Verify{" "}
            <code>HMAC_SHA256(signing_secret, `${"{timestamp}.${rawBody}"}`)</code>.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <pre className="rounded-xl bg-slate-950 text-slate-100 p-4 font-mono text-xs overflow-x-auto">{`const crypto = require("crypto");
const ts = req.headers["x-timestamp"];
const sigHeader = req.headers["x-signature"]; // t=...,v1=...
const expected = crypto
  .createHmac("sha256", process.env.EMBASSY_WEBHOOK_SECRET)
  .update(\`\${ts}.\${rawBody}\`)
  .digest("hex");`}</pre>
        </CardContent>
      </Card>
    </div>
  );
}
