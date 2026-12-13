import { NextResponse, type NextRequest } from "next/server";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { settlePaystackFunding } from "@/lib/wallet";

export async function GET(request: NextRequest) {
  const session = await getCurrentSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const reference = request.nextUrl.searchParams.get("reference");
  if (!reference) {
    return NextResponse.json(
      { error: "Missing transaction reference" },
      { status: 400 }
    );
  }

  const admin = createAdminSupabaseClient();
  const { data: reqRow } = await admin
    .from("funding_requests")
    .select("user_id")
    .eq("reference", reference)
    .single();

  if (!reqRow || (reqRow.user_id !== session.userId && session.profile.role !== "admin")) {
    return NextResponse.json({ error: "Reference not found" }, { status: 404 });
  }

  try {
    const settled = await settlePaystackFunding(reference);
    return NextResponse.json({ success: true, ...settled });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Payment verification failed",
      },
      { status: 400 }
    );
  }
}
