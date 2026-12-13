"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, Eye, XCircle } from "lucide-react";
import { formatNaira } from "@/lib/utils/currency";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface TransferItem {
  id: string;
  reference: string;
  amount_kobo: number;
  bank_account_label: string | null;
  sender_name: string | null;
  sender_bank: string | null;
  proof_file_path: string | null;
  status: string;
  rejection_reason: string | null;
  created_at: string;
  userEmail: string;
  userName: string;
}

export function TransfersManager({ items }: { items: TransferItem[] }) {
  const router = useRouter();
  const [rejectReasons, setRejectReasons] = React.useState<Record<string, string>>({});
  const [busyId, setBusyId] = React.useState<string | null>(null);

  async function previewProof(path: string) {
    const res = await fetch(
      `/api/files/signed-url?bucket=funding-proofs&path=${encodeURIComponent(path)}`
    );
    const data = await res.json();
    if (!res.ok || !data.url) {
      toast.error(data.error || "Unable to open proof");
      return;
    }
    window.open(data.url, "_blank", "noopener,noreferrer");
  }

  async function review(fundingId: string, decision: "approve" | "reject") {
    const reason = rejectReasons[fundingId] || "";
    if (decision === "reject" && !reason.trim()) {
      toast.error("Enter a rejection reason first.");
      return;
    }

    setBusyId(fundingId);
    try {
      const res = await fetch("/api/admin/transfers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fundingId,
          decision,
          rejectionReason: reason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Action failed");
        return;
      }
      toast.success(
        decision === "approve"
          ? "Transfer approved & wallet credited!"
          : "Transfer rejected"
      );
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Bank Transfer Requests ({items.length})</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">
            No bank transfer requests found.
          </p>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-border p-4 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-lg text-primary">
                    {formatNaira(item.amount_kobo)}
                  </div>
                  <div className="text-sm font-medium">
                    {item.userName} ({item.userEmail})
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Sender: {item.sender_name} ({item.sender_bank}) • To:{" "}
                    {item.bank_account_label} • Ref:{" "}
                    <span className="font-mono">{item.reference}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      item.status === "approved" || item.status === "completed"
                        ? "success"
                        : item.status === "rejected"
                          ? "destructive"
                          : "accent"
                    }
                    className="capitalize"
                  >
                    {item.status}
                  </Badge>
                  {item.proof_file_path && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => previewProof(item.proof_file_path!)}
                    >
                      <Eye className="h-4 w-4" /> View Proof
                    </Button>
                  )}
                </div>
              </div>

              {item.status === "pending" && (
                <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-border">
                  <Input
                    placeholder="Rejection reason (if rejecting)"
                    value={rejectReasons[item.id] || ""}
                    onChange={(e) =>
                      setRejectReasons((prev) => ({
                        ...prev,
                        [item.id]: e.target.value,
                      }))
                    }
                    className="flex-1"
                  />
                  <Button
                    size="sm"
                    disabled={busyId === item.id}
                    onClick={() => review(item.id, "approve")}
                  >
                    <CheckCircle2 className="h-4 w-4" /> Approve &amp; Credit
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={busyId === item.id}
                    onClick={() => review(item.id, "reject")}
                  >
                    <XCircle className="h-4 w-4" /> Reject
                  </Button>
                </div>
              )}

              {item.rejection_reason && (
                <p className="text-xs text-destructive">
                  Rejection Reason: {item.rejection_reason}
                </p>
              )}
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
