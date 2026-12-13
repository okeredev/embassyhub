import { z } from "zod";

export const nigeriaPhoneSchema = z
  .string()
  .trim()
  .regex(
    /^(?:\+?234|0)[789][01]\d{8}$/,
    "Enter a valid Nigerian phone number (e.g. 08012345678 or +2348012345678)"
  );

const COMMON_WEAK_PASSWORDS = new Set([
  "password",
  "password1",
  "password123",
  "12345678",
  "123456789",
  "1234567890",
  "qwerty123",
  "admin123",
  "nigeria123",
  "embassy123",
  "letmein1",
  "welcome1",
  "iloveyou",
  "00000000",
]);

export interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  label: "Too weak" | "Weak" | "Fair" | "Good" | "Strong";
  checks: {
    minLength: boolean;
    hasUpper: boolean;
    hasLower: boolean;
    hasNumber: boolean;
    hasSymbol: boolean;
    notCommon: boolean;
  };
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const minLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);
  const notCommon =
    password.length > 0 && !COMMON_WEAK_PASSWORDS.has(password.toLowerCase());

  let scoreCount = 0;
  if (minLength) scoreCount += 1;
  if (hasUpper && hasLower) scoreCount += 1;
  if (hasNumber) scoreCount += 1;
  if (hasSymbol || password.length >= 12) scoreCount += 1;
  if (!notCommon) scoreCount = Math.min(scoreCount, 1);

  const score = Math.min(4, Math.max(0, scoreCount)) as 0 | 1 | 2 | 3 | 4;
  const labels: Record<0 | 1 | 2 | 3 | 4, PasswordStrengthResult["label"]> = {
    0: "Too weak",
    1: "Weak",
    2: "Fair",
    3: "Good",
    4: "Strong",
  };

  return {
    score,
    label: labels[score],
    checks: { minLength, hasUpper, hasLower, hasNumber, hasSymbol, notCommon },
  };
}

export const strongPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password cannot exceed 72 characters")
  .refine((val) => /[a-z]/.test(val), {
    message: "Password must include at least one lowercase letter",
  })
  .refine((val) => /[A-Z]/.test(val), {
    message: "Password must include at least one uppercase letter",
  })
  .refine((val) => /\d/.test(val), {
    message: "Password must include at least one number",
  })
  .refine((val) => !COMMON_WEAK_PASSWORDS.has(val.toLowerCase()), {
    message: "That password is too common. Choose a stronger password.",
  });

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters").max(72),
  turnstileToken: z.string().optional(),
  website: z.string().optional(),
});

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(120),
    phone: nigeriaPhoneSchema,
    email: z.string().trim().email("Enter a valid email address"),
    password: strongPasswordSchema,
    confirmPassword: z.string(),
    turnstileToken: z.string().optional(),
    website: z.string().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  turnstileToken: z.string().optional(),
  website: z.string().optional(),
});

export const resendVerificationSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  turnstileToken: z.string().optional(),
  website: z.string().optional(),
});

export const resetPasswordSchema = z
  .object({
    password: strongPasswordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const paystackInitializeSchema = z.object({
  amountNaira: z.coerce
    .number()
    .min(500, "Minimum funding amount is ₦500")
    .max(500000, "Maximum single Paystack funding is ₦500,000"),
});

export const bankTransferSchema = z.object({
  amountNaira: z.coerce
    .number()
    .min(500, "Minimum transfer amount is ₦500")
    .max(10000000, "Maximum single transfer is ₦10,000,000"),
  bankAccountLabel: z.string().trim().min(2, "Select the destination bank account"),
  senderName: z.string().trim().min(2, "Enter sender account name").max(120),
  senderBank: z.string().trim().min(2, "Enter sender bank name").max(120),
  reference: z.string().trim().min(3).max(80).optional(),
});

export const beneficiarySchema = z.object({
  type: z.enum(["phone", "meter", "smartcard"]),
  label: z.string().trim().min(2).max(60),
  identifier: z.string().trim().min(5).max(30),
  providerCode: z.string().trim().min(2).max(40),
  customerName: z.string().trim().max(120).optional().nullable(),
});

export const agentApplicationSchema = z.object({
  businessName: z.string().trim().min(2, "Business name is required").max(120),
  businessAddress: z.string().trim().min(5, "Business address is required").max(250),
  expectedMonthlyVolume: z.string().trim().min(2).max(80),
  reason: z.string().trim().min(10, "Tell us a little about your business").max(1000),
});

export const apiClientApplicationSchema = z.object({
  businessName: z.string().trim().min(2, "Business or app name is required").max(120),
  websiteUrl: z.string().trim().url("Enter a valid URL").optional().or(z.literal("")),
  useCase: z.string().trim().min(10, "Describe how you plan to integrate our API").max(1000),
});
