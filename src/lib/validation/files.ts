export const ALLOWED_UPLOAD_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export function sanitizeFileName(fileName: string): string {
  const cleaned = fileName
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned.slice(0, 80) || "document";
}

export function validateUploadedFile(
  file: { name: string; type: string; size: number },
  maxBytes = MAX_UPLOAD_BYTES
): { valid: true } | { valid: false; error: string } {
  if (!file || file.size <= 0) {
    return { valid: false, error: "File cannot be empty." };
  }
  if (file.size > maxBytes) {
    const mb = Math.round(maxBytes / (1024 * 1024));
    return { valid: false, error: `File exceeds maximum size of ${mb} MB.` };
  }
  if (
    !ALLOWED_UPLOAD_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_UPLOAD_MIME_TYPES)[number]
    )
  ) {
    return {
      valid: false,
      error: "Only PDF, JPG, PNG, and WebP files are allowed.",
    };
  }
  return { valid: true };
}
