import type { ServiceFieldSchema } from "@/types";

export interface DynamicFormValidationResult {
  valid: boolean;
  sanitizedData: Record<string, string | number>;
  errors: Record<string, string>;
}

export function validateDynamicFormData(
  schema: ServiceFieldSchema[],
  input: Record<string, unknown>
): DynamicFormValidationResult {
  const sanitizedData: Record<string, string | number> = {};
  const errors: Record<string, string> = {};

  for (const field of schema) {
    const raw = input[field.name];
    const strVal =
      raw === undefined || raw === null ? "" : String(raw).trim();

    if (field.required && strVal === "") {
      errors[field.name] = `${field.label} is required`;
      continue;
    }

    if (strVal === "") {
      continue;
    }

    if (field.type === "number") {
      const num = Number(strVal);
      if (!Number.isFinite(num) || num <= 0) {
        errors[field.name] = `${field.label} must be a valid positive number`;
        continue;
      }
      sanitizedData[field.name] = num;
      continue;
    }

    if (field.type === "email") {
      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(strVal);
      if (!emailOk) {
        errors[field.name] = `${field.label} must be a valid email address`;
        continue;
      }
    }

    if (field.pattern) {
      try {
        const regex = new RegExp(field.pattern);
        if (!regex.test(strVal)) {
          errors[field.name] = `${field.label} format is invalid`;
          continue;
        }
      } catch {
        // Ignore malformed admin regex pattern
      }
    }

    if (
      field.type === "select" &&
      Array.isArray(field.options) &&
      field.options.length > 0 &&
      !field.options.includes(strVal)
    ) {
      errors[field.name] = `Invalid choice for ${field.label}`;
      continue;
    }

    sanitizedData[field.name] = strVal;
  }

  return {
    valid: Object.keys(errors).length === 0,
    sanitizedData,
    errors,
  };
}
