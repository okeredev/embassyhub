import type { IWhatsAppProvider, NotificationSendResult, WhatsAppMessage } from "./types";

export function normalizeNigeriaPhone(phone: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  if (digits.startsWith("234") && digits.length === 13) return digits;
  if (digits.startsWith("0") && digits.length === 11) {
    return `234${digits.slice(1)}`;
  }
  return digits;
}

export class TermiiWhatsAppProvider implements IWhatsAppProvider {
  readonly name = "termii";

  async sendMessage(msg: WhatsAppMessage): Promise<NotificationSendResult> {
    const apiKey = process.env.TERMII_API_KEY;
    const senderId = process.env.TERMII_SENDER_ID || "EmbassyHub";
    const baseUrl = process.env.TERMII_BASE_URL || "https://v3.api.termii.com";

    if (!apiKey) {
      console.info("[TermiiWhatsAppProvider:console]", msg);
      return { ok: true, providerMessageId: `console-termii-${Date.now()}` };
    }

    try {
      const res = await fetch(`${baseUrl}/api/sms/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: normalizeNigeriaPhone(msg.phone),
          from: senderId,
          sms: msg.message,
          type: "plain",
          channel: "whatsapp",
          api_key: apiKey,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        return {
          ok: false,
          error: json.message || "Termii WhatsApp request failed",
        };
      }
      return {
        ok: true,
        providerMessageId: String(json.message_id || json.messageId || Date.now()),
      };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Termii request error",
      };
    }
  }
}
