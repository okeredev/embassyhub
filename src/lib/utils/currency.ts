/**
 * Format integer kobo into Nigerian Naira string (e.g. 380000 -> "₦3,800.00" or "₦3,800").
 */
export function formatNaira(
  kobo: number,
  options: { showDecimals?: boolean } = {}
): string {
  const { showDecimals = false } = options;
  const naira = (Number.isFinite(kobo) ? kobo : 0) / 100;
  const hasRemainder = Math.round(kobo) % 100 !== 0;

  const formatted = new Intl.NumberFormat("en-NG", {
    minimumFractionDigits: showDecimals || hasRemainder ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(naira);

  return `₦${formatted}`;
}

/**
 * Convert a Naira number (user input) safely into integer kobo.
 */
export function nairaToKobo(naira: number): number {
  if (!Number.isFinite(naira) || naira < 0) {
    throw new Error("Invalid Naira amount");
  }
  return Math.round(naira * 100);
}

/**
 * Convert integer kobo into Naira decimal.
 */
export function koboToNaira(kobo: number): number {
  return (Number.isFinite(kobo) ? kobo : 0) / 100;
}
