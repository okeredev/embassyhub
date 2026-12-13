import { normalizeNigeriaPhone } from "./termii";
import type { IWhatsAppProvider, NotificationSendResult, WhatsAppMessage } from "./types";

export class MetaWhatsAppCloudProvider implements IWhatsAppProvider {
  readonly name = "meta";

  async sendMessage(msg: WhatsAppMessage): Promise<NotificationSendResult> {
    const token = process.env.WHATSAPP_CLOUD_ACCESS_TOKEN;
    const phoneNumberId = process.env.WHATSAPP_CLOUD_PHONE_NUMBER_ID;

    if (!token || !phoneNumberId) {
      console.info("[MetaWhatsAppCloudProvider:console]", msg);
      return { ok: true, providerMessageId: `console-meta-${Date.now()}` };
    }

    try {
      const res = await fetch(
        `https://graph.facebook.com/v20.0/${phoneNumberId}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: normalizeNigeriaPhone(msg.phone),
            type: "text",
            text: { body: msg.message },
          }),
        }
      );

      const json = await res.json();
      if (!res.ok) {
        return {
          ok: false,
          error: json.error?.message || "WhatsApp Cloud API error",
        };
      }
      return {
        ok: true,
        providerMessageId: json.messages?.[0]?.id || String(Date.now()),
      };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "WhatsApp Cloud request error",
      };
    }
  }
}

export class ConsoleWhatsAppProvider implements IWhatsAppProvider {
  readonly name = "console";

  async sendMessage(msg: WhatsAppMessage): Promise<NotificationSendResult> {
    console.info("[WhatsApp:console]", {
      phone: msg.phone,
      message: msg.message,
    });
    return { ok: true, providerMessageId: `console-${Date.now()}` };
  }
}
