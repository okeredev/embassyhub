import { NextResponse } from "next/server";
import { rateLimitHeaders, type RateLimitResult } from "@/lib/rate-limit";

export type ApiV1ErrorCode =
  | "INSUFFICIENT_BALANCE"
  | "SERVICE_UNAVAILABLE"
  | "INVALID_FIELDS"
  | "DUPLICATE_REFERENCE"
  | "RATE_LIMITED"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "INTERNAL_ERROR";

export function apiSuccess<T>(
  data: T,
  options?: { status?: number; rateLimit?: RateLimitResult; headers?: Record<string, string> }
) {
  const headers: Record<string, string> = {
    ...(options?.rateLimit ? rateLimitHeaders(options.rateLimit) : {}),
    ...(options?.headers || {}),
  };

  return NextResponse.json(
    {
      success: true,
      data,
      error: null,
    },
    { status: options?.status ?? 200, headers }
  );
}

export function apiError(
  code: ApiV1ErrorCode,
  message: string,
  status: number,
  options?: { rateLimit?: RateLimitResult; details?: Record<string, unknown> }
) {
  const headers: Record<string, string> = options?.rateLimit
    ? rateLimitHeaders(options.rateLimit)
    : {};

  return NextResponse.json(
    {
      success: false,
      data: null,
      error: {
        code,
        message,
        ...(options?.details ? { details: options.details } : {}),
      },
    },
    { status, headers }
  );
}
