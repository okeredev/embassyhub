import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { TransfersManager } from "@/components/admin/transfers-manager";

export const dynamic = "force-dynamic";

export default async function AdminTransfersPage() {
  const admin = createAdminSupabaseClient();
  const { data } = await admin
    .from("funding_requests")
    .select("*, profiles!funding_requests_user_id_fkey(full_name, email)")
    .eq("method", "bank_transfer")
    .order("created_at", { ascending: false })
    .limit(100);

  const items = (data || []).map((r) => {
    const p = r.profiles as unknown as { full_name?: string; email?: string } | null;
    return {
      id: r.id,
      reference: r.reference,
      amount_kobo: r.amount_kobo,
      bank_account_label: r.bank_account_label,
      sender_name: r.sender_name,
      sender_bank: r.sender_bank,
      proof_file_path: r.proof_file_path,
      status: r.status,
      rejection_reason: r.rejection_reason,
      created_at: r.created_at,
      userEmail: p?.email || "",
      userName: p?.full_name || "User",
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Bank Transfer Approvals</h1>
        <p className="text-sm text-muted-foreground">
          Inspect uploaded receipts and approve or reject manual wallet deposits.
        </p>
      </div>
      <TransfersManager items={items} />
    </div>
  );
}
