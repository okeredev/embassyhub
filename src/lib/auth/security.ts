import crypto from "crypto";
import type { NextRequest } from "next/server";

export const AUTH_LIMITS = {
  loginIpMax: 20,
  loginIpWindowSec: 300,
  loginEmailFailMax: 5,
  loginEmailWindowSec: 900,
  registerIpMax: 10,
  registerIpWindowSec: 600,
  registerEmailMax: 4,
  registerEmailWindowSec: 600,
  forgotIpMax: 8,
  forgotIpWindowSec: 600,
  forgotEmailMax: 4,
  forgotEmailWindowSec: 600,
  resendIpMax: 6,
  resendIpWindowSec: 600,
  resendEmailMax: 3,
  resendEmailWindowSec: 600,
} as const;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Computes a short SHA-256 hash so raw email addresses are not stored in rate-limit keys.
 */
export function hashAuthIdentifier(value: string): string {
  return crypto
    .createHash("sha256")
    .update(value.trim().toLowerCase())
    .digest("hex")
    .slice(0, 16);
}

/**
 * Verifies same-origin browser requests to protect auth endpoints against cross-site POST CSRF.
 */
export function verifySameOrigin(request: NextRequest | Request): {
  ok: boolean;
  error?: string;
} {
  const originHeader = request.headers.get("origin");
  if (!originHeader) {
    return { ok: true };
  }

  let originHost: string;
  try {
    originHost = new URL(originHeader).host.toLowerCase();
  } catch {
    return { ok: false, error: "Invalid request origin." };
  }

  const allowedHosts = new Set<string>();
  const hostHeader = request.headers.get("host");
  if (hostHeader) {
    allowedHosts.add(hostHeader.toLowerCase());
  }

  const forwardedHost = request.headers.get("x-forwarded-host");
  if (forwardedHost) {
    allowedHosts.add(forwardedHost.split(",")[0].trim().toLowerCase());
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (appUrl) {
    try {
      allowedHosts.add(new URL(appUrl).host.toLowerCase());
    } catch {
      // Ignore invalid NEXT_PUBLIC_APP_URL
    }
  }

  if (allowedHosts.size > 0 && !allowedHosts.has(originHost)) {
    return {
      ok: false,
      error: "Cross-site request blocked for security.",
    };
  }

  return { ok: true };
}

/**
 * Hidden honeypot field check: genuine human users leave the invisible `website` field empty.
 */
export function isHoneypotTriggered(website: string | undefined | null): boolean {
  return Boolean(website && website.trim().length > 0);
}

export interface TurnstileVerificationResult {
  ok: boolean;
  bypassed?: boolean;
  error?: string;
}

/**
 * Verifies a Cloudflare Turnstile response token on the server.
 * Fails closed if the public Turnstile widget is enabled without a secret key,
 * and allows clean setup before Turnstile keys are configured.
 */
export async function verifyTurnstileToken(
  token: string | undefined | null,
  remoteIp: string
): Promise<TurnstileVerificationResult> {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();
  const secretKey = process.env.TURNSTILE_SECRET_KEY?.trim();

  if (siteKey && !secretKey) {
    return {
      ok: false,
      error:
        "Bot protection is half-configured: TURNSTILE_SECRET_KEY is missing in environment variables.",
    };
  }

  if (!secretKey) {
    return { ok: true, bypassed: true };
  }

  const trimmedToken = token?.trim();
  if (!trimmedToken) {
    return {
      ok: false,
      error: "Please complete the human verification check and try again.",
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    const body = new URLSearchParams({
      secret: secretKey,
      response: trimmedToken,
      ...(remoteIp && remoteIp !== "127.0.0.1" ? { remoteip: remoteIp } : {}),
    });

    const response = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
        signal: controller.signal,
      }
    );

    if (!response.ok) {
      return {
        ok: false,
        error: "Unable to verify security check right now. Please try again.",
      };
    }

    const result = (await response.json()) as {
      success?: boolean;
      "error-codes"?: string[];
    };

    if (!result.success) {
      return {
        ok: false,
        error: "Human verification expired or failed. Please check the box and retry.",
      };
    }

    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "Security verification timed out. Please retry on your connection.",
    };
  } finally {
    clearTimeout(timer);
  }
}

export function formatLockoutMinutes(resetEpoch: number): number {
  const secondsLeft = Math.max(60, resetEpoch - Math.floor(Date.now() / 1000));
  return Math.ceil(secondsLeft / 60);
}
