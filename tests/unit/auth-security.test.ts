import { describe, expect, it } from "vitest";
import { sanitizeNextPath } from "@/lib/auth/redirect";
import {
  formatLockoutMinutes,
  hashAuthIdentifier,
  isHoneypotTriggered,
  normalizeEmail,
  verifySameOrigin,
  verifyTurnstileToken,
} from "@/lib/auth/security";
import { getClientIp } from "@/lib/utils/ip";
import {
  checkRateLimit,
  peekRateLimit,
  rateLimitHeaders,
  resetRateLimit,
} from "@/lib/rate-limit";
import {
  evaluatePasswordStrength,
  strongPasswordSchema,
} from "@/lib/validation/schemas";

describe("Post-auth redirect sanitization", () => {
  it("allows safe internal app routes", () => {
    expect(sanitizeNextPath("/dashboard")).toBe("/dashboard");
    expect(sanitizeNextPath("/services/waec-result-checker-pin?ref=1")).toBe(
      "/services/waec-result-checker-pin?ref=1"
    );
  });

  it("blocks protocol-relative, backslash, and external open redirects", () => {
    expect(sanitizeNextPath("//evil.com")).toBe("/dashboard");
    expect(sanitizeNextPath("/\\evil.com")).toBe("/dashboard");
    expect(sanitizeNextPath("https://evil.com")).toBe("/dashboard");
    expect(sanitizeNextPath("javascript:alert(1)")).toBe("/dashboard");
    expect(sanitizeNextPath("/dashboard\r\nSet-Cookie: a=1")).toBe("/dashboard");
    expect(sanitizeNextPath(null, "/login")).toBe("/login");
  });
});

describe("Password strength & common password checks", () => {
  it("rejects weak or trivial passwords", () => {
    expect(strongPasswordSchema.safeParse("short1A").success).toBe(false);
    expect(strongPasswordSchema.safeParse("alllowercase1").success).toBe(false);
    expect(strongPasswordSchema.safeParse("ALLUPPERCASE1").success).toBe(false);
    expect(strongPasswordSchema.safeParse("NoNumbersHere").success).toBe(false);
    expect(strongPasswordSchema.safeParse("Password123").success).toBe(false);
    expect(strongPasswordSchema.safeParse("12345678").success).toBe(false);
  });

  it("accepts strong passwords and scores strength cleanly", () => {
    expect(strongPasswordSchema.safeParse("EmbassyHub2026!").success).toBe(true);
    const strong = evaluatePasswordStrength("EmbassyHub2026!");
    expect(strong.score).toBe(4);
    expect(strong.label).toBe("Strong");
    expect(strong.checks.minLength).toBe(true);
    expect(strong.checks.hasUpper).toBe(true);
    expect(strong.checks.hasLower).toBe(true);
    expect(strong.checks.hasNumber).toBe(true);
  });
});

describe("Auth rate-limit cooldown, origin CSRF, IP extraction & Turnstile", () => {
  it("detects filled honeypot fields cleanly", () => {
    expect(isHoneypotTriggered(undefined)).toBe(false);
    expect(isHoneypotTriggered("")).toBe(false);
    expect(isHoneypotTriggered("   ")).toBe(false);
    expect(isHoneypotTriggered("https://spam.example")).toBe(true);
  });

  it("normalizes emails and hashes rate-limit keys deterministically", () => {
    expect(normalizeEmail("  User@Example.COM ")).toBe("user@example.com");
    expect(hashAuthIdentifier("User@Example.com")).toBe(
      hashAuthIdentifier(" user@example.com ")
    );
    expect(hashAuthIdentifier("User@Example.com")).toHaveLength(16);
  });

  it("validates same-origin browser requests and blocks cross-origin CSRF attempts", () => {
    const validReq = new Request("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "http://localhost:3000",
      },
    });
    expect(verifySameOrigin(validReq).ok).toBe(true);

    const evilReq = new Request("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "https://evil-attacker.com",
      },
    });
    expect(verifySameOrigin(evilReq).ok).toBe(false);
  });

  it("prioritizes trusted proxy IP headers and sanitizes malformed headers", () => {
    const req = new Request("http://localhost:3000/api/auth/login", {
      headers: {
        "x-forwarded-for": "1.2.3.4",
        "cf-connecting-ip": "102.89.32.14",
      },
    });
    expect(getClientIp(req)).toBe("102.89.32.14");

    const poisonedReq = new Request("http://localhost:3000/api/auth/login", {
      headers: {
        "x-forwarded-for": "not-an-ip-injection;drop",
      },
    });
    expect(getClientIp(poisonedReq)).toBe("127.0.0.1");
  });

  it("enforces failed-login lockouts without blocking before threshold and resets cleanly", async () => {
    const key = `test:login:fail:${Date.now()}`;
    await resetRateLimit(key);

    const before = await peekRateLimit(key, 3, 900);
    expect(before.allowed).toBe(true);
    expect(before.currentCount).toBe(0);

    await checkRateLimit(key, 3, 900);
    await checkRateLimit(key, 3, 900);
    const thirdFail = await checkRateLimit(key, 3, 900);
    expect(thirdFail.allowed).toBe(true);

    const lockedPeek = await peekRateLimit(key, 3, 900);
    expect(lockedPeek.allowed).toBe(false);
    expect(lockedPeek.remaining).toBe(0);

    const headers = rateLimitHeaders(lockedPeek);
    expect(headers["Retry-After"]).toBeDefined();
    expect(formatLockoutMinutes(lockedPeek.resetEpoch)).toBeGreaterThanOrEqual(1);

    await resetRateLimit(key);
    const afterReset = await peekRateLimit(key, 3, 900);
    expect(afterReset.allowed).toBe(true);
    expect(afterReset.currentCount).toBe(0);
  });

  it("fails closed when Turnstile site key or secret key is mismatched", async () => {
    const prevSecret = process.env.TURNSTILE_SECRET_KEY;
    const prevSite = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    delete process.env.TURNSTILE_SECRET_KEY;
    delete process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

    const bypassed = await verifyTurnstileToken("", "127.0.0.1");
    expect(bypassed.ok).toBe(true);
    expect(bypassed.bypassed).toBe(true);

    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = "0x4AAAAAAA";
    const halfConfigured = await verifyTurnstileToken("token", "127.0.0.1");
    expect(halfConfigured.ok).toBe(false);

    delete process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    process.env.TURNSTILE_SECRET_KEY = "1x0000000000000000000000000000000AA";
    const missingToken = await verifyTurnstileToken("", "127.0.0.1");
    expect(missingToken.ok).toBe(false);

    if (prevSecret === undefined) {
      delete process.env.TURNSTILE_SECRET_KEY;
    } else {
      process.env.TURNSTILE_SECRET_KEY = prevSecret;
    }
    if (prevSite === undefined) {
      delete process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    } else {
      process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = prevSite;
    }
  });
});
