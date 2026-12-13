"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { formatNaira } from "@/lib/utils/currency";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface OrderRow {
  id: string;
  order_number: string;
  source: string;
  is_sandbox: boolean;
  status: string;
  fulfilment_type: string;
  total_amount_kobo: number;
  assigned_staff_id: string | null;
  created_at: string;
  serviceName: string;
  customerEmail: string;
  apiBusinessName: string | null;
}

interface StaffMember {
  id: string;
  full_name: string;
  email: string;
}

export function OrdersQueueManager({
  orders,
  staffList,
}: {
  orders: OrderRow[];
  staffList: StaffMember[];
}) {
  const router = useRouter();

  async function assignStaff(orderId: string, staffId: string) {
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId,
        assignedStaffId: staffId || null,
      }),
    });
    if (!res.ok) {
      toast.error("Failed to assign staff");
      return;
    }
    toast.success("Staff assignment updated");
    router.refresh();
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Order #</TableHead>
          <TableHead>Service &amp; Source</TableHead>
          <TableHead>Customer</TableHead>
          <TableHead>Amount</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Assign Staff</TableHead>
          <TableHead></TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {orders.map((o) => (
          <TableRow key={o.id}>
            <TableCell className="font-mono text-xs font-semibold">
              {o.order_number}
            </TableCell>
            <TableCell>
              <div className="font-medium flex items-center gap-1.5 flex-wrap">
                <span>{o.serviceName}</span>
                {o.source === "api" && (
                  <Badge variant="accent">
                    API{o.apiBusinessName ? `: ${o.apiBusinessName}` : ""}
                  </Badge>
                )}
                {o.is_sandbox && <Badge variant="outline">Sandbox</Badge>}
              </div>
              <div className="text-xs text-muted-foreground">
                {o.fulfilment_type} • {new Date(o.created_at).toLocaleString("en-NG")}
              </div>
            </TableCell>
            <TableCell className="text-xs">{o.customerEmail}</TableCell>
            <TableCell className="font-semibold">
              {formatNaira(o.total_amount_kobo)}
            </TableCell>
            <TableCell>
              <Badge
                variant={
                  o.status === "completed"
                    ? "success"
                    : o.status === "refunded" || o.status === "failed"
                      ? "destructive"
                      : "secondary"
                }
                className="capitalize"
              >
                {o.status}
              </Badge>
            </TableCell>
            <TableCell>
              {o.fulfilment_type === "manual" ? (
                <Select
                  className="min-w-36"
                  value={o.assigned_staff_id || ""}
                  onChange={(e) => assignStaff(o.id, e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {staffList.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.full_name || s.email}
                    </option>
                  ))}
                </Select>
              ) : (
                <span className="text-xs text-muted-foreground">Auto VTU</span>
              )}
            </TableCell>
            <TableCell className="text-right">
              <Button size="sm" variant="outline" asChild>
                <Link href={`/staff/jobs/${o.id}`}>Open</Link>
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
