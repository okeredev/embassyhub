import Link from "next/link";
import { Megaphone } from "lucide-react";
import type { AnnouncementBannerSetting } from "@/types";
import { cn } from "@/lib/utils/cn";

export function AnnouncementBanner({
  banner,
}: {
  banner: AnnouncementBannerSetting;
}) {
  if (!banner?.enabled || !banner.text) return null;

  const variantClasses = {
    info: "bg-primary text-primary-foreground",
    success: "bg-emerald-700 text-white",
    warning: "bg-amber-600 text-white",
  }[banner.variant || "info"];

  return (
    <div className={cn("w-full px-4 py-2 text-xs sm:text-sm", variantClasses)}>
      <div className="mx-auto max-w-7xl flex items-center justify-center gap-2 text-center flex-wrap">
        <Megaphone className="h-4 w-4 shrink-0" />
        <span className="font-medium">{banner.text}</span>
        {banner.link_href && banner.link_text && (
          <Link
            href={banner.link_href}
            className="underline font-semibold underline-offset-4 hover:opacity-90"
          >
            {banner.link_text} →
          </Link>
        )}
      </div>
    </div>
  );
}
