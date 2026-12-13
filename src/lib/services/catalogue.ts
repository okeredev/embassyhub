import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import {
  FALLBACK_BANNER,
  FALLBACK_BRAND,
  FALLBACK_CATEGORIES,
  FALLBACK_SERVICES,
  type CategoryRecord,
} from "./fallback-catalogue";
import type {
  AnnouncementBannerSetting,
  BrandSetting,
  RequiredDocumentSpec,
  ServiceFieldSchema,
  ServiceRecord,
} from "@/types";

function mapServiceRow(
  row: Record<string, unknown>,
  categoriesById: Map<string, CategoryRecord>
): ServiceRecord {
  const cat = categoriesById.get(String(row.category_id)) || null;
  return {
    id: String(row.id),
    category_id: String(row.category_id),
    name: String(row.name),
    slug: String(row.slug),
    short_description: String(row.short_description),
    description: String(row.description),
    customer_price_kobo: Number(row.customer_price_kobo),
    agent_price_kobo: Number(row.agent_price_kobo),
    cost_price_kobo: Number(row.cost_price_kobo),
    is_available: Boolean(row.is_available),
    is_featured: Boolean(row.is_featured),
    fulfilment_type: row.fulfilment_type as "automatic" | "manual",
    allow_manual_fallback: Boolean(row.allow_manual_fallback),
    vtu_provider_code: (row.vtu_provider_code as string | null) ?? null,
    vtu_service_type: (row.vtu_service_type as string | null) ?? null,
    image_url: (row.image_url as string | null) ?? null,
    form_schema: Array.isArray(row.form_schema)
      ? (row.form_schema as ServiceFieldSchema[])
      : [],
    required_documents: Array.isArray(row.required_documents)
      ? (row.required_documents as RequiredDocumentSpec[])
      : [],
    estimated_time: String(row.estimated_time || "15 - 30 mins"),
    sort_order: Number(row.sort_order ?? 0),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
    category: cat
      ? {
          id: cat.id,
          name: cat.name,
          slug: cat.slug,
          icon: cat.icon,
        }
      : null,
  };
}

export async function getPublicSettings(): Promise<{
  brand: BrandSetting;
  banner: AnnouncementBannerSetting;
}> {
  if (!isSupabaseConfigured()) {
    return { brand: FALLBACK_BRAND, banner: FALLBACK_BANNER };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
      .from("settings")
      .select("key, value")
      .in("key", ["brand", "announcement_banner"])
      .eq("is_public", true);

    const map = new Map<string, unknown>();
    for (const row of data || []) {
      map.set(row.key, row.value);
    }

    return {
      brand: (map.get("brand") as BrandSetting) || FALLBACK_BRAND,
      banner:
        (map.get("announcement_banner") as AnnouncementBannerSetting) ||
        FALLBACK_BANNER,
    };
  } catch {
    return { brand: FALLBACK_BRAND, banner: FALLBACK_BANNER };
  }
}

export async function getCatalogueData(): Promise<{
  categories: CategoryRecord[];
  services: ServiceRecord[];
  usingFallback: boolean;
}> {
  if (!isSupabaseConfigured()) {
    return {
      categories: FALLBACK_CATEGORIES,
      services: FALLBACK_SERVICES,
      usingFallback: true,
    };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const [{ data: categoriesData, error: catErr }, { data: servicesData, error: svcErr }] =
      await Promise.all([
        supabase
          .from("service_categories")
          .select("*")
          .eq("is_active", true)
          .order("sort_order", { ascending: true }),
        supabase
          .from("services")
          .select("*")
          .order("sort_order", { ascending: true })
          .order("name", { ascending: true }),
      ]);

    if (catErr || svcErr || !categoriesData?.length) {
      return {
        categories: FALLBACK_CATEGORIES,
        services: FALLBACK_SERVICES,
        usingFallback: true,
      };
    }

    const categories = categoriesData as CategoryRecord[];
    const catMap = new Map(categories.map((c) => [c.id, c]));
    const services = (servicesData || []).map((row) =>
      mapServiceRow(row as unknown as Record<string, unknown>, catMap)
    );

    return { categories, services, usingFallback: false };
  } catch {
    return {
      categories: FALLBACK_CATEGORIES,
      services: FALLBACK_SERVICES,
      usingFallback: true,
    };
  }
}

export async function getServiceBySlug(
  slug: string
): Promise<ServiceRecord | null> {
  const { services } = await getCatalogueData();
  return services.find((s) => s.slug === slug) ?? null;
}
