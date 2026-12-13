import { MessageCircle } from "lucide-react";

export function WhatsAppFab({ whatsappNumber }: { whatsappNumber: string }) {
  const cleanNumber = whatsappNumber.replace(/[^\d]/g, "") || "2348000000000";
  const href = `https://wa.me/${cleanNumber}?text=${encodeURIComponent(
    "Hello, I need assistance with a digital service order."
  )}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="no-print fixed bottom-5 right-5 z-40 flex h-14 items-center gap-2 rounded-full bg-emerald-600 px-4 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-105 hover:bg-emerald-700"
    >
      <MessageCircle className="h-5 w-5" />
      <span className="hidden sm:inline">WhatsApp Support</span>
    </a>
  );
}
