import { NextResponse, type NextRequest } from "next/server";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { getVtuProvider } from "@/lib/vtu";

export async function GET(request: NextRequest) {
  const session = await getCurrentSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const kind = request.nextUrl.searchParams.get("kind");
  const provider = await getVtuProvider(false);

  if (kind === "data-plans") {
    const network = request.nextUrl.searchParams.get("network") || undefined;
    const plans = await provider.getDataPlans(network);
    return NextResponse.json({ plans });
  }

  if (kind === "cable-bouquets") {
    const cable = request.nextUrl.searchParams.get("provider") || undefined;
    const bouquets = await provider.getCableBouquets(cable);
    return NextResponse.json({ bouquets });
  }

  return NextResponse.json({ error: "Invalid lookup kind" }, { status: 400 });
}

export async function POST(request: NextRequest) {
  const session = await getCurrentSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: {
    kind?: "meter" | "smartcard";
    disco?: string;
    meterNumber?: string;
    meterType?: "prepaid" | "postpaid";
    provider?: string;
    smartcardNumber?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const vtu = await getVtuProvider(false);

  if (body.kind === "meter" && body.disco && body.meterNumber) {
    const res = await vtu.verifyMeter({
      disco: body.disco,
      meterNumber: body.meterNumber,
      meterType: body.meterType || "prepaid",
    });
    return NextResponse.json(res);
  }

  if (body.kind === "smartcard" && body.provider && body.smartcardNumber) {
    const res = await vtu.verifySmartcard({
      provider: body.provider,
      smartcardNumber: body.smartcardNumber,
    });
    return NextResponse.json(res);
  }

  return NextResponse.json({ error: "Missing verification parameters" }, { status: 400 });
}
