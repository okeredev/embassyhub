import { Resend } from "resend";
import type { EmailMessage, IEmailProvider, NotificationSendResult } from "./types";

export class ResendEmailProvider implements IEmailProvider {
  private client: Resend | null;
  private from: string;

  constructor() {
    const apiKey = process.env.RESEND_API_KEY;
    this.client = apiKey ? new Resend(apiKey) : null;
    this.from =
      process.env.EMAIL_FROM ||
      `${process.env.NEXT_PUBLIC_BRAND_NAME || "EmbassyHub"} <noreply@embassyhub.ng>`;
  }

  async sendEmail(message: EmailMessage): Promise<NotificationSendResult> {
    if (!this.client) {
      console.info("[ResendEmailProvider:console]", {
        to: message.to,
        subject: message.subject,
      });
      return { ok: true, providerMessageId: `console-${Date.now()}` };
    }

    try {
      const { data, error } = await this.client.emails.send({
        from: this.from,
        to: [message.to],
        subject: message.subject,
        html: message.html,
        text: message.text,
      });

      if (error) {
        return { ok: false, error: error.message };
      }
      return { ok: true, providerMessageId: data?.id };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Email send failed",
      };
    }
  }
}
