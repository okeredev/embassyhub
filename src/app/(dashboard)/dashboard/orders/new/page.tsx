import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAuth } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getServiceBySlug } from "@/lib/services/catalogue";
import { DynamicOrderForm } from "@/components/orders/dynamic-order-form";
import type { AgentTierRecord } from "@/types";

export const dynamic = "force-dynamic";

export default async function NewOrderPage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string }>;
}) {
  const params = await searchParams;
  const session = await requireAuth("/dashboard/orders/new");

  if (!params.service) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Place a Service Order</h1>
        <p className="text-muted-foreground">
          Choose a service from the catalogue to start an order.
        </p>
        <Link href="/services" className="text-primary font-semibold underline">
          Browse Service Catalogue →
        </Link>
      </div>
    );
  }

  const service = await getServiceBySlug(params.service);
  if (!service) notFound();

  const supabase = await createServerSupabaseClient();
  const [{ data: beneficiaries }, { data: agentTier }] = await Promise.all([
    supabase
      .from("beneficiaries")
      .select("id, type, label, identifier, provider_code, customer_name")
      .eq("user_id", session.userId)
      .order("created_at", { ascending: false }),
    session.profile.agent_tier_id
      ? supabase
          .from("agent_tiers")
          .select("*")
          .eq("id", session.profile.agent_tier_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  return (
    <div className="space-y-6">
      <Link
        href={`/services/${service.slug}`}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" /> Back to {service.name}
      </Link>

      <DynamicOrderForm
        service={service}
        role={session.profile.role}
        agentTier={(agentTier as AgentTierRecord | null) ?? null}
        walletBalanceKobo={session.walletBalanceKobo}
        beneficiaries={
          (beneficiaries as Array<{
            id: string;
            type: "phone" | "meter" | "smartcard";
            label: string;
            identifier: string;
            provider_code: string;
            customer_name: string | null;
          }>) || []
        }
      />
    </div>
  );
}
