import type { Metadata } from "next";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { getPublicSettings } from "@/lib/services/catalogue";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Reach our support team by phone, WhatsApp, or email.",
};

export default async function ContactPage() {
  const { brand } = await getPublicSettings();
  const waHref = `https://wa.me/${brand.whatsapp_number.replace(/[^\d]/g, "")}`;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Contact Support
        </h1>
        <p className="text-muted-foreground">
          Have a question about an order, wallet transfer, or API integration?
          We are ready to help.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <MessageCircle className="h-5 w-5 text-emerald-600" /> WhatsApp
              Support
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Fastest response for active order questions and bank transfer
              checks.
            </p>
            <Button asChild className="bg-emerald-600 hover:bg-emerald-700 text-white">
              <a href={waHref} target="_blank" rel="noopener noreferrer">
                Chat on WhatsApp
              </a>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Phone className="h-5 w-5 text-primary" /> Phone Line
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-sm font-semibold">{brand.support_phone}</p>
            <p className="text-xs text-muted-foreground">
              Monday – Saturday, 8:00 AM – 7:00 PM WAT
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Mail className="h-5 w-5 text-primary" /> Email
            </CardTitle>
          </CardHeader>
          <CardContent>
            <a
              href={`mailto:${brand.support_email}`}
              className="text-sm font-semibold text-primary hover:underline"
            >
              {brand.support_email}
            </a>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <MapPin className="h-5 w-5 text-primary" /> Physical Office
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{brand.address}</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
