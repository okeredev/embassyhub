"use client";

import type { UseFormRegisterReturn } from "react-hook-form";

/**
 * Hidden anti-bot honeypot field. Real users never see or fill this field.
 */
export function HoneypotField({
  registration,
}: {
  registration: UseFormRegisterReturn;
}) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
    >
      <label htmlFor="website">Website</label>
      <input
        id="website"
        type="text"
        tabIndex={-1}
        autoComplete="off"
        {...registration}
      />
    </div>
  );
}
