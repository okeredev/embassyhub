export function getPublicEnv() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in environment."
    );
  }

  return {
    appUrl: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
    brandName: process.env.NEXT_PUBLIC_BRAND_NAME || "EmbassyHub",
    supabaseUrl,
    supabaseAnonKey,
    paystackPublicKey: process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY || "",
  };
}

export function getServerEnv() {
  const pub = getPublicEnv();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) {
    throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY in environment.");
  }

  return {
    ...pub,
    serviceRoleKey,
    paystackSecretKey: process.env.PAYSTACK_SECRET_KEY || "",
    vtuProvider: (process.env.VTU_PROVIDER || "sandbox") as
      | "sandbox"
      | "vtpass"
      | "clubkonnect",
    whatsappProvider: (process.env.WHATSAPP_PROVIDER || "console") as
      | "console"
      | "termii"
      | "meta",
    resendApiKey: process.env.RESEND_API_KEY || "",
    emailFrom:
      process.env.EMAIL_FROM || `${pub.brandName} <noreply@embassyhub.ng>`,
    cronSecret: process.env.CRON_SECRET || "",
  };
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  return Boolean(
    url &&
      anonKey &&
      !url.includes("your-project-ref") &&
      !anonKey.includes("your-supabase")
  );
}

export function isTurnstileConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY &&
      process.env.TURNSTILE_SECRET_KEY
  );
}

export function isGoogleAuthEnabled(): boolean {
  return process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED !== "false";
}
