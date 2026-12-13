import { AnnouncementBanner } from "@/components/layout/announcement-banner";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { WhatsAppFab } from "@/components/layout/whatsapp-fab";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { getPublicSettings } from "@/lib/services/catalogue";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [{ brand, banner }, session] = await Promise.all([
    getPublicSettings(),
    getCurrentSessionUser(),
  ]);

  return (
    <div className="min-h-screen flex flex-col">
      <AnnouncementBanner banner={banner} />
      <Navbar
        brandName={brand.name}
        user={
          session
            ? {
                fullName: session.profile.full_name || session.email,
                role: session.profile.role,
                walletBalanceKobo: session.walletBalanceKobo,
              }
            : null
        }
      />
      <main className="flex-1">{children}</main>
      <Footer brand={brand} />
      <WhatsAppFab whatsappNumber={brand.whatsapp_number} />
    </div>
  );
}
