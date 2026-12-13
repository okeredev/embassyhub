import { NextResponse, type NextRequest } from "next/server";
import { processPendingWebhookRetries } from "@/lib/api-v1/webhooks";

async function handleCron(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization") || "";
  if (secret && authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const processed = await processPendingWebhookRetries(30);
  return NextResponse.json({ ok: true, processed });
}

export async function GET(request: NextRequest) {
  return handleCron(request);
}

export async function POST(request: NextRequest) {
  return handleCron(request);
}
