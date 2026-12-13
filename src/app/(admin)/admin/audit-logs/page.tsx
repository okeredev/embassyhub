import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { Badge } from "@/components/ui/badge";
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

export default async function AdminAuditLogsPage() {
  const admin = createAdminSupabaseClient();
  const { data: logs } = await admin
    .from("audit_logs")
    .select("*, profiles!audit_logs_actor_id_fkey(full_name, email)")
    .order("created_at", { ascending: false })
    .limit(150);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Immutable Audit Logs</h1>
        <p className="text-sm text-muted-foreground">
          Complete history of all admin and staff actions. Rows cannot be edited
          or deleted.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Events ({logs?.length ?? 0})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Timestamp</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Entity</TableHead>
                <TableHead>Reason / IP</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(logs || []).map((log) => {
                const actor = log.profiles as unknown as {
                  full_name?: string;
                  email?: string;
                } | null;
                return (
                  <TableRow key={log.id}>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString("en-NG")}
                    </TableCell>
                    <TableCell className="text-xs">
                      <div className="font-medium">
                        {actor?.full_name || actor?.email || "System"}
                      </div>
                      {log.actor_role && (
                        <Badge variant="outline" className="text-[10px] capitalize">
                          {log.actor_role}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs font-semibold">
                      {log.action}
                    </TableCell>
                    <TableCell className="text-xs font-mono">
                      {log.entity_type}
                      {log.entity_id ? `:${log.entity_id.slice(0, 8)}` : ""}
                    </TableCell>
                    <TableCell className="text-xs">
                      <div>{log.reason || "—"}</div>
                      <div className="text-muted-foreground font-mono">
                        {log.ip_address || ""}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
