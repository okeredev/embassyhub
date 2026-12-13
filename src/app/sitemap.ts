import type { MetadataRoute } from "next";
import { getCatalogueData } from "@/lib/services/catalogue";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "https://embassyhub.ng"
  ).replace(/\/$/, "");

  const staticRoutes = [
    "",
    "/services",
    "/developers",
    "/about",
    "/contact",
    "/terms",
    "/privacy",
    "/refund-policy",
    "/login",
    "/register",
  ];

  const { services } = await getCatalogueData();

  return [
    ...staticRoutes.map((route) => ({
      url: `${baseUrl}${route}`,
      changeFrequency: "weekly" as const,
      priority: route === "" ? 1.0 : 0.8,
    })),
    ...services.map((svc) => ({
      url: `${baseUrl}/services/${svc.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
