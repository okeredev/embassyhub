import { NextResponse, type NextRequest } from "next/server";
import { buildOpenApiSpec } from "@/lib/api-v1/openapi";

export async function GET(request: NextRequest) {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin;
  return NextResponse.json(buildOpenApiSpec(baseUrl));
}
