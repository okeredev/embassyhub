import { NextResponse, type NextRequest } from "next/server";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { agentApplicationSchema } from "@/lib/validation/schemas";

export async function POST(request: NextRequest) {
  const session = await getCurrentSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (session.profile.role !== "customer") {
    return NextResponse.json(
      { error: "Only customer accounts can apply for an Agent upgrade." },
      { status: 400 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = agentApplicationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid application details" },
      { status: 400 }
    );
  }

  const supabase = await createServerSupabaseClient();

  const { data: pending } = await supabase
    .from("agent_applications")
    .select("id")
    .eq("user_id", session.userId)
    .eq("status", "pending")
    .maybeSingle();

  if (pending) {
    return NextResponse.json(
      { error: "You already have a pending agent application under review." },
      { status: 409 }
    );
  }

  const { data, error } = await supabase
    .from("agent_applications")
    .insert({
      user_id: session.userId,
      business_name: parsed.data.businessName,
      business_address: parsed.data.businessAddress,
      expected_monthly_volume: parsed.data.expectedMonthlyVolume,
      reason: parsed.data.reason,
      status: "pending",
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ application: data }, { status: 201 });
}
