import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/env";

export interface RateLimitResult {
  allowed: boolean;
  currentCount: number;
  limit: number;
  remaining: number;
  resetEpoch: number;
}

const memoryBuckets = new Map<string, { windowStartMs: number; count: number }>();

function checkInMemoryFallback(
  bucketKey: string,
  limit: number,
  windowSeconds: number
): RateLimitResult {
  const now = Date.now();
  const windowMs = windowSeconds * 1000;
  const existing = memoryBuckets.get(bucketKey);

  if (!existing || existing.windowStartMs + windowMs <= now) {
    memoryBuckets.set(bucketKey, { windowStartMs: now, count: 1 });
    return {
      allowed: true,
      currentCount: 1,
      limit,
      remaining: Math.max(0, limit - 1),
      resetEpoch: Math.floor((now + windowMs) / 1000),
    };
  }

  existing.count += 1;
  return {
    allowed: existing.count <= limit,
    currentCount: existing.count,
    limit,
    remaining: Math.max(0, limit - existing.count),
    resetEpoch: Math.floor((existing.windowStartMs + windowMs) / 1000),
  };
}

function peekInMemoryFallback(
  bucketKey: string,
  limit: number,
  windowSeconds: number
): RateLimitResult {
  const now = Date.now();
  const windowMs = windowSeconds * 1000;
  const existing = memoryBuckets.get(bucketKey);

  if (!existing || existing.windowStartMs + windowMs <= now) {
    return {
      allowed: true,
      currentCount: 0,
      limit,
      remaining: limit,
      resetEpoch: Math.floor((now + windowMs) / 1000),
    };
  }

  return {
    allowed: existing.count < limit,
    currentCount: existing.count,
    limit,
    remaining: Math.max(0, limit - existing.count),
    resetEpoch: Math.floor((existing.windowStartMs + windowMs) / 1000),
  };
}

export async function checkRateLimit(
  bucketKey: string,
  limit: number,
  windowSeconds = 60
): Promise<RateLimitResult> {
  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return checkInMemoryFallback(bucketKey, limit, windowSeconds);
  }

  try {
    const admin = createAdminSupabaseClient();
    const { data, error } = await admin.rpc("check_rate_limit", {
      p_bucket_key: bucketKey,
      p_limit: limit,
      p_window_seconds: windowSeconds,
    });

    if (error || !data || typeof data !== "object") {
      return checkInMemoryFallback(bucketKey, limit, windowSeconds);
    }

    const row = data as Record<string, unknown>;
    return {
      allowed: Boolean(row.allowed),
      currentCount: Number(row.current_count ?? 1),
      limit: Number(row.limit ?? limit),
      remaining: Number(row.remaining ?? 0),
      resetEpoch: Number(row.reset_epoch ?? Math.floor(Date.now() / 1000) + windowSeconds),
    };
  } catch {
    return checkInMemoryFallback(bucketKey, limit, windowSeconds);
  }
}

/**
 * Inspects a rate-limit bucket without incrementing it, e.g. to check
 * whether an account is currently in failed-login cooldown before verifying credentials.
 */
export async function peekRateLimit(
  bucketKey: string,
  limit: number,
  windowSeconds = 60
): Promise<RateLimitResult> {
  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return peekInMemoryFallback(bucketKey, limit, windowSeconds);
  }

  try {
    const admin = createAdminSupabaseClient();
    const { data, error } = await admin
      .from("rate_limit_buckets")
      .select("window_start, request_count")
      .eq("bucket_key", bucketKey)
      .maybeSingle();

    if (error || !data) {
      return peekInMemoryFallback(bucketKey, limit, windowSeconds);
    }

    const now = Date.now();
    const windowMs = windowSeconds * 1000;
    const windowStartMs = new Date(data.window_start).getTime();

    if (Number.isNaN(windowStartMs) || windowStartMs + windowMs <= now) {
      return {
        allowed: true,
        currentCount: 0,
        limit,
        remaining: limit,
        resetEpoch: Math.floor((now + windowMs) / 1000),
      };
    }

    const count = Number(data.request_count ?? 0);
    return {
      allowed: count < limit,
      currentCount: count,
      limit,
      remaining: Math.max(0, limit - count),
      resetEpoch: Math.floor((windowStartMs + windowMs) / 1000),
    };
  } catch {
    return peekInMemoryFallback(bucketKey, limit, windowSeconds);
  }
}

/**
 * Clears a rate-limit bucket (used after a successful sign-in to clear failed attempts).
 */
export async function resetRateLimit(bucketKey: string): Promise<void> {
  memoryBuckets.delete(bucketKey);

  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return;
  }

  try {
    const admin = createAdminSupabaseClient();
    await admin.from("rate_limit_buckets").delete().eq("bucket_key", bucketKey);
  } catch {
    // Non-fatal cleanup
  }
}

export function rateLimitHeaders(result: RateLimitResult): Record<string, string> {
  const retryAfterSeconds = Math.max(
    1,
    result.resetEpoch - Math.floor(Date.now() / 1000)
  );
  return {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(result.resetEpoch),
    ...(result.allowed ? {} : { "Retry-After": String(retryAfterSeconds) }),
  };
}
