import Link from "next/link";
import { CheckCircle2, Clock } from "lucide-react";
import { requireAuth } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { AgentApplicationForm } from "@/components/dashboard/agent-application-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AgentPage() {
  const session = await requireAuth("/dashboard/agent");
  const supabase = await createServerSupabaseClient();

  const [{ data: applications }, { data: tiers }] = await Promise.all([
    supabase
      .from("agent_applications")
      .select("*")
      .eq("user_id", session.userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("agent_tiers")
      .select("*")
      .order("discount_value", { ascending: true }),
  ]);

  const activeTier = tiers?.find((t) => t.id === session.profile.agent_tier_id);
  const latestApp = applications?.[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Agent &amp; Reseller Program</h1>
        <p className="text-sm text-muted-foreground">
          Unlock wholesale discounts on all exam scratch cards, JAMB services,
          VTU bills, and agency filings.
        </p>
      </div>

      {session.profile.role === "agent" ? (
        <Card className="border-primary/40 bg-secondary/40">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-primary">
              <CheckCircle2 className="h-5 w-5" /> Active Agent Account
            </CardTitle>
            <CardDescription>
              Tier: <strong>{activeTier?.name || "Standard Agent"}</strong>
              {activeTier?.description ? ` — ${activeTier.description}` : ""}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm">
              Agent prices are automatically displayed and charged whenever you
              browse or place orders on the platform.
            </p>
            <Button asChild>
              <Link href="/services">Browse Agent Prices</Link>
            </Button>
          </CardContent>
        </Card>
      ) : latestApp?.status === "pending" ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-accent" /> Application Under Review
            </CardTitle>
            <CardDescription>
              Submitted on {new Date(latestApp.created_at).toLocaleString("en-NG")}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>
              <strong>Business:</strong> {latestApp.business_name}
            </p>
            <Badge variant="accent">Pending Admin Approval</Badge>
          </CardContent>
        </Card>
      ) : (
        <>
          {latestApp?.status === "rejected" && (
            <Card className="border-destructive/40">
              <CardContent className="p-4 text-sm">
                <strong>Previous application rejected:</strong>{" "}
                {latestApp.rejection_reason || "Please review and resubmit."}
              </CardContent>
            </Card>
          )}
          <AgentApplicationForm />
        </>
      )}

      {tiers && tiers.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Available Reseller Tiers</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {tiers.map((tier) => (
              <div
                key={tier.id}
                className="rounded-xl border border-border p-4 space-y-1.5"
              >
                <div className="font-semibold">{tier.name}</div>
                <div className="text-xs text-primary font-medium">
                  {tier.discount_type === "tier_price"
                    ? "Base Agent Pricing"
                    : `${tier.discount_value}% Additional Discount`}
                </div>
                <p className="text-xs text-muted-foreground">{tier.description}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
