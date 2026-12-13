import { requireAuth } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { BeneficiariesManager } from "@/components/dashboard/beneficiaries-manager";

export const dynamic = "force-dynamic";

export default async function BeneficiariesPage() {
  const session = await requireAuth("/dashboard/beneficiaries");
  const supabase = await createServerSupabaseClient();

  const { data } = await supabase
    .from("beneficiaries")
    .select("*")
    .eq("user_id", session.userId)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Saved Beneficiaries</h1>
        <p className="text-sm text-muted-foreground">
          Quickly autofill airtime, data, electricity, and Cable TV checkouts.
        </p>
      </div>
      <BeneficiariesManager initialItems={(data as never[]) || []} />
    </div>
  );
}
