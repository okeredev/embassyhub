import crypto from "crypto";
import type { ApiEnvironment } from "@/types";

export function hashApiKey(rawKey: string): string {
  return crypto.createHash("sha256").update(rawKey).digest("hex");
}

export function generateApiKey(environment: ApiEnvironment): {
  rawKey: string;
  keyPrefix: string;
  keyHash: string;
} {
  const randomSecret = crypto.randomBytes(24).toString("hex");
  const envTag = environment === "live" ? "sk_live_" : "sk_test_";
  const rawKey = `${envTag}${randomSecret}`;
  const keyPrefix = rawKey.slice(0, 14);
  const keyHash = hashApiKey(rawKey);

  return { rawKey, keyPrefix, keyHash };
}
