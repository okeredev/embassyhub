import { NextResponse, type NextRequest } from "next/server";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

const ALLOWED_BUCKETS = new Set([
  "order-documents",
  "order-results",
  "funding-proofs",
]);

export async function GET(request: NextRequest) {
  const session = await getCurrentSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const bucket = request.nextUrl.searchParams.get("bucket") || "";
  const path = request.nextUrl.searchParams.get("path") || "";

  if (!ALLOWED_BUCKETS.has(bucket) || !path || path.includes("..")) {
    return NextResponse.json({ error: "Invalid file reference" }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const isStaffOrAdmin =
    session.profile.role === "admin" || session.profile.role === "staff";

  let authorized = false;

  if (bucket === "funding-proofs") {
    if (session.profile.role === "admin") {
      authorized = true;
    } else {
      const { data: funding } = await admin
        .from("funding_requests")
        .select("user_id")
        .eq("proof_file_path", path)
        .maybeSingle();
      authorized = funding?.user_id === session.userId;
    }
  } else {
    if (isStaffOrAdmin) {
      authorized = true;
    } else {
      const { data: fileRow } = await admin
        .from("order_files")
        .select("order_id")
        .eq("storage_bucket", bucket)
        .eq("storage_path", path)
        .maybeSingle();

      if (fileRow) {
        const { data: order } = await admin
          .from("orders")
          .select("user_id")
          .eq("id", fileRow.order_id)
          .maybeSingle();
        authorized = order?.user_id === session.userId;
      }
    }
  }

  if (!authorized) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data, error } = await admin.storage
    .from(bucket)
    .createSignedUrl(path, 300);

  if (error || !data?.signedUrl) {
    return NextResponse.json(
      { error: "Unable to generate download link" },
      { status: 500 }
    );
  }

  return NextResponse.json({ url: data.signedUrl });
}
