import { z } from "zod";

export const nigeriaPhoneSchema = z
  .string()
  .trim()
  .regex(
    /^(?:\+?234|0)[789][01]\d{8}$/,
    "Enter a valid Nigerian phone number (e.g. 08012345678 or +2348012345678)"
  );

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(120),
    phone: nigeriaPhoneSchema,
    email: z.string().trim().email("Enter a valid email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(72),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});

export const resetPasswordSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters").max(72),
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
