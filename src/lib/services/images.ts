import type { ServiceRecord } from "@/types";

const CATEGORY_IMAGE_MAP: Record<string, string> = {
  "exam-pins": "/images/svc-exam-pins.jpg",
  "jamb-services": "/images/svc-jamb.jpg",
  "cac-services": "/images/svc-cac.jpg",
  "nimc-identity": "/images/svc-nimc.jpg",
  "government-services": "/images/svc-government.jpg",
  admissions: "/images/svc-admissions.jpg",
  "telecom-bills": "/images/svc-telecom.jpg",
  "office-services": "/images/svc-office.svg",
};

export function getCategoryImage(
  slug?: string | null,
  imageUrl?: string | null
): string {
  if (imageUrl) return imageUrl;
  if (slug && CATEGORY_IMAGE_MAP[slug]) return CATEGORY_IMAGE_MAP[slug];
  return "/images/hero-banner.jpg";
}

export function getServiceImage(
  service: Pick<ServiceRecord, "slug" | "image_url" | "category">
): string {
  if (service.image_url) return service.image_url;
  if (service.slug.startsWith("jamb-epin-")) {
    return "/images/svc-jamb-pin.jpg";
  }
  if (
    service.slug === "electricity-bill-payment" ||
    service.slug === "cable-tv-subscription"
  ) {
    return "/images/svc-bills.jpg";
  }
  if (service.slug === "airtime-topup" || service.slug === "data-bundles") {
    return "/images/svc-telecom.jpg";
  }
  if (service.category?.slug && CATEGORY_IMAGE_MAP[service.category.slug]) {
    return CATEGORY_IMAGE_MAP[service.category.slug];
  }
  return "/images/svc-exam-pins.jpg";
}
