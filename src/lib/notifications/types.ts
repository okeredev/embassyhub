export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export interface NotificationSendResult {
  ok: boolean;
  providerMessageId?: string;
  error?: string;
}

export interface IEmailProvider {
  sendEmail(message: EmailMessage): Promise<NotificationSendResult>;
}

export interface WhatsAppMessage {
  phone: string;
  message: string;
  templateParams?: Record<string, string>;
}

export interface IWhatsAppProvider {
  readonly name: string;
  sendMessage(msg: WhatsAppMessage): Promise<NotificationSendResult>;
}
