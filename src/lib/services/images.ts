import type { ServiceRecord } from "@/types";

const KNOWN_CATEGORY_CARDS = new Set([
  "exam-pins",
  "jamb-services",
  "cac-services",
  "nimc-identity",
  "bvn-services",
  "government-services",
  "admissions",
  "telecom-bills",
  "office-services",
]);

const KNOWN_SERVICE_CARDS = new Set([
  "waec-result-checker-pin",
  "neco-result-checker-pin",
  "nabteb-result-checker-pin",
  "nbais-result-checker-pin",
  "waec-gce-pin",
  "jamb-epin-utme-no-mock",
  "jamb-epin-utme-with-mock",
  "jamb-epin-direct-entry",
  "jamb-epin-trial-mock",
  "jamb-original-result-printing",
  "jamb-admission-letter-printing",
  "jamb-olevel-upload",
  "jamb-change-of-course-institution",
  "jamb-check-admission-status",
  "jamb-olevel-result-screenshot",
  "jamb-retrieve-reg-number",
  "jamb-retrieve-profile-code",
  "jamb-retrieve-phone-email",
  "jamb-password-reset",
  "jamb-otp-by-email",
  "jamb-transfer-approval-accept-admission",
  "jamb-print-indemnity-form",
  "jamb-reprinting",
  "jamb-regularisation",
  "cac-business-name-registration",
  "cac-company-ltd-registration",
  "cac-ngo-trustees-registration",
  "cac-annual-returns-filing",
  "cac-search-status-report",
  "nin-registration",
  "nin-modification",
  "nin-slip-printing",
  "nin-verification-validation",
  "retrieve-lost-nin",
  "bvn-retrieval",
  "bvn-modification",
  "bvn-nin-validation",
  "tin-registration-retrieval",
  "international-passport-assistance",
  "nysc-registration-assistance",
  "nysc-call-up-letter-printing",
  "post-utme-forms",
  "university-polytechnic-application-forms",
  "school-fee-payment-assistance",
  "waec-digital-certificate",
  "neco-digital-certificate",
  "nabteb-digital-certificate",
  "airtime-topup",
  "data-bundles",
  "electricity-bill-payment",
  "cable-tv-subscription",
  "document-typing",
  "document-printing",
  "cv-writing",
]);

export function getCategoryImage(
  slug?: string | null,
  imageUrl?: string | null
): string {
  if (imageUrl && imageUrl.startsWith("/images/cards/")) return imageUrl;
  if (slug && KNOWN_CATEGORY_CARDS.has(slug)) {
    return `/images/cards/cat-${slug}.svg`;
  }
  return "/images/cards/cat-exam-pins.svg";
}

export function getServiceImage(
  service: Pick<ServiceRecord, "slug" | "image_url" | "category">
): string {
  if (service.image_url && service.image_url.startsWith("/images/cards/")) {
    return service.image_url;
  }
  if (KNOWN_SERVICE_CARDS.has(service.slug)) {
    return `/images/cards/${service.slug}.svg`;
  }
  if (service.image_url) return service.image_url;
  if (service.category?.slug && KNOWN_CATEGORY_CARDS.has(service.category.slug)) {
    return `/images/cards/cat-${service.category.slug}.svg`;
  }
  return "/images/cards/waec-result-checker-pin.svg";
}
