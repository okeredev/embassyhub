import crypto from "crypto";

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
 * Sanitizes post-auth redirect targets to allow only local relative paths, blocking open redirects.
 */
export function sanitizeNextPath(
  rawNext: string | null | undefined,
  fallback = "/dashboard"
): string {
  if (!rawNext) return fallback;
  const trimmed = rawNext.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    trimmed.includes("\\") ||
    /[\r\n\t\0]/.test(trimmed)
  ) {
    return fallback;
  }
  return trimmed;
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
 * Verifies a Cloudflare Turnstile response token on the server when TURNSTILE_SECRET_KEY is configured.
 * Free tier friendly: degrades gracefully when Turnstile keys are not yet added to the environment.
 */
export async function verifyTurnstileToken(
  token: string | undefined | null,
  remoteIp: string
): Promise<TurnstileVerificationResult> {
  const secretKey = process.env.TURNSTILE_SECRET_KEY?.trim();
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
      ...(remoteIp && remoteIp !== "0.0.0.0" ? { remoteip: remoteIp } : {}),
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
        error: "Security verification expired or failed. Please retry.",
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
