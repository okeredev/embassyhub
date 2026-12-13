import Link from "next/link";
import { requireRole } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { formatNaira } from "@/lib/utils/currency";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

export default async function StaffQueuePage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  const session = await requireRole(["staff", "admin"], "/staff");
  const admin = createAdminSupabaseClient();

  let query = admin
    .from("orders")
    .select(
      "*, services(name), profiles!orders_user_id_fkey(full_name, email, phone), api_clients(business_name)"
    )
    .eq("fulfilment_type", "manual")
    .order("created_at", { ascending: false })
    .limit(100);

  if (session.profile.role === "staff") {
    query = query.or(
      `assigned_staff_id.is.null,assigned_staff_id.eq.${session.userId}`
    );
  }

  if (
    params.status &&
    ["submitted", "processing", "completed", "refunded"].includes(params.status)
  ) {
    query = query.eq(
      "status",
      params.status as "submitted" | "processing" | "completed" | "refunded"
    );
  }

  const { data: jobs } = await query;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Manual Jobs Queue</h1>
        <p className="text-sm text-muted-foreground">
          Claim open jobs, upload processed slips/certificates, and update order
          status.
        </p>
      </div>

      <div className="flex gap-2 flex-wrap">
        {["all", "submitted", "processing", "completed", "refunded"].map((st) => (
          <Button
            key={st}
            size="sm"
            variant={(params.status || "all") === st ? "default" : "outline"}
            asChild
          >
            <Link href={st === "all" ? "/staff" : `/staff?status=${st}`}>
              <span className="capitalize">{st}</span>
            </Link>
          </Button>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Jobs ({jobs?.length ?? 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {!jobs?.length ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              No matching manual jobs right now.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order #</TableHead>
                  <TableHead>Service &amp; Source</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Assigned</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {jobs.map((job) => {
                  const svc = job.services as unknown as { name?: string } | null;
                  const cust = job.profiles as unknown as {
                    full_name?: string;
                    email?: string;
                  } | null;
                  const apiClient = job.api_clients as unknown as {
                    business_name?: string;
                  } | null;

                  return (
                    <TableRow key={job.id}>
                      <TableCell className="font-mono text-xs font-semibold">
                        {job.order_number}
                      </TableCell>
                      <TableCell>
                        <div className="font-medium flex items-center gap-2 flex-wrap">
                          <span>{svc?.name || "Service"}</span>
                          {job.source === "api" && (
                            <Badge variant="accent">
                              API: {apiClient?.business_name || "Reseller"}
                            </Badge>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {formatNaira(job.total_amount_kobo)} •{" "}
                          {new Date(job.created_at).toLocaleString("en-NG")}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">{cust?.full_name || "User"}</div>
                        <div className="text-xs text-muted-foreground">
                          {cust?.email}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            job.status === "completed"
                              ? "success"
                              : job.status === "refunded"
                                ? "destructive"
                                : "secondary"
                          }
                          className="capitalize"
                        >
                          {job.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs">
                        {job.assigned_staff_id === session.userId
                          ? "Assigned to you"
                          : job.assigned_staff_id
                            ? "Assigned"
                            : "Unassigned"}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" asChild>
                          <Link href={`/staff/jobs/${job.id}`}>Process Job</Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
