/**
 * Sanitizes post-auth redirect targets so only safe relative app routes are allowed.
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
