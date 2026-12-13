import type { NextRequest } from "next/server";

const SAFE_IP_RE = /^[0-9a-fA-F.:]{3,45}$/;

function sanitizeIp(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  return SAFE_IP_RE.test(trimmed) ? trimmed : null;
}

/**
 * Extracts the client IP prioritizing platform-verified edge headers
 * before X-Forwarded-For to reduce IP-spoofing rate-limit bypasses.
 */
export function getClientIp(request: NextRequest | Request): string {
  const vercelIp = sanitizeIp(request.headers.get("x-vercel-forwarded-for"));
  if (vercelIp) return vercelIp;

  const cfIp = sanitizeIp(request.headers.get("cf-connecting-ip"));
  if (cfIp) return cfIp;

  const realIp = sanitizeIp(request.headers.get("x-real-ip"));
  if (realIp) return realIp;

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded
      .split(",")
      .map((part) => sanitizeIp(part))
      .filter((ip): ip is string => Boolean(ip));
    if (parts.length > 0) {
      return parts[0];
    }
  }

  return "127.0.0.1";
}
