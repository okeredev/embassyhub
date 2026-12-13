import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/env";
import { formatNaira } from "@/lib/utils/currency";
import { ResendEmailProvider } from "./resend";
import { TermiiWhatsAppProvider } from "./termii";
import {
  ConsoleWhatsAppProvider,
  MetaWhatsAppCloudProvider,
} from "./whatsapp-cloud";
import type { IWhatsAppProvider } from "./types";
import type { OrderStatus } from "@/types";

export function getWhatsAppProvider(): IWhatsAppProvider {
  const mode = process.env.WHATSAPP_PROVIDER || "console";
  if (mode === "termii") return new TermiiWhatsAppProvider();
  if (mode === "meta") return new MetaWhatsAppCloudProvider();
  return new ConsoleWhatsAppProvider();
}

function renderTemplate(
  template: string,
  vars: Record<string, string>
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => vars[key] ?? "");
}

function defaultTemplateForStatus(status: OrderStatus): string {
  switch (status) {
    case "submitted":
      return "Your order {{order_number}} ({{service_name}}) has been received.";
    case "processing":
      return "Your order {{order_number}} ({{service_name}}) is now being processed.";
    case "completed":
      return "Your order {{order_number}} ({{service_name}}) is completed! {{delivery_summary}}";
    case "failed":
      return "Your order {{order_number}} ({{service_name}}) failed: {{reason}}.";
    case "refunded":
      return "Order {{order_number}} ({{service_name}}) has been refunded ({{amount}}) to your wallet.";
  }
}

export async function dispatchOrderStatusNotifications(params: {
  orderId: string;
  userId: string;
  orderNumber: string;
  serviceName: string;
  status: OrderStatus;
  amountKobo: number;
  reason?: string | null;
  deliverySummary?: string | null;
  isSandbox?: boolean;
}) {
  if (params.isSandbox || !isSupabaseConfigured()) return;

  const admin = createAdminSupabaseClient();
  const [{ data: profile }, { data: tplSetting }] = await Promise.all([
    admin
      .from("profiles")
      .select("email, phone, full_name")
      .eq("id", params.userId)
      .single(),
    admin
      .from("settings")
      .select("value")
      .eq("key", "notification_templates")
      .maybeSingle(),
  ]);

  if (!profile) return;

  const templates = (tplSetting?.value as Record<string, string> | null) || {};
  const templateKey = `order_${params.status}`;
  const rawTemplate =
    templates[templateKey] || defaultTemplateForStatus(params.status);

  const message = renderTemplate(rawTemplate, {
    order_number: params.orderNumber,
    service_name: params.serviceName,
    reason: params.reason || "",
    amount: formatNaira(params.amountKobo),
    delivery_summary: params.deliverySummary || "",
  }).trim();

  const title = `Order ${params.orderNumber} — ${params.status.toUpperCase()}`;

  // 1. In-app notification
  await admin.from("notifications").insert({
    user_id: params.userId,
    order_id: params.orderId,
    channel: "in_app",
    event_type: `order.${params.status}`,
    title,
    message,
    status: "sent",
  });

  const brandName = process.env.NEXT_PUBLIC_BRAND_NAME || "EmbassyHub";
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  // 2. Email notification (Resend)
  if (profile.email) {
    const emailProvider = new ResendEmailProvider();
    const html = `
      <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="color: #065f46; margin-top: 0;">${brandName} Order Update</h2>
        <p>Hello ${profile.full_name || "Customer"},</p>
        <p>${message}</p>
        ${
          params.deliverySummary
            ? `<div style="background: #ecfdf5; border: 1px solid #a7f3d0; padding: 12px; border-radius: 8px; margin: 16px 0;"><strong>Delivery Details:</strong><br/>${params.deliverySummary}</div>`
            : ""
        }
        <p><a href="${appUrl}/dashboard/orders/${params.orderId}" style="display:inline-block; background:#065f46; color:#ffffff; padding:10px 18px; border-radius:8px; text-decoration:none; font-weight:600;">View Order &amp; Receipt</a></p>
      </div>
    `;
    const emailRes = await emailProvider.sendEmail({
      to: profile.email,
      subject: `${brandName}: ${title}`,
      html,
      text: `${message}\nView order: ${appUrl}/dashboard/orders/${params.orderId}`,
    });

    await admin.from("notifications").insert({
      user_id: params.userId,
      order_id: params.orderId,
      channel: "email",
      event_type: `order.${params.status}`,
      title,
      message,
      status: emailRes.ok ? "sent" : "failed",
      provider_message_id: emailRes.providerMessageId ?? null,
      error_message: emailRes.error ?? null,
    });
  }

  // 3. WhatsApp notification (Termii / Meta / Console)
  if (profile.phone) {
    const waProvider = getWhatsAppProvider();
    const waRes = await waProvider.sendMessage({
      phone: profile.phone,
      message: `[${brandName}] ${message}`,
    });

    await admin.from("notifications").insert({
      user_id: params.userId,
      order_id: params.orderId,
      channel: "whatsapp",
      event_type: `order.${params.status}`,
      title,
      message,
      status: waRes.ok ? "sent" : "failed",
      provider_message_id: waRes.providerMessageId ?? null,
      error_message: waRes.error ?? null,
    });
  }
}
