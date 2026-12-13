"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, Loader2, Play, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function StaffJobActions({
  orderId,
  currentStatus,
  initialStaffNotes,
}: {
  orderId: string;
  currentStatus: string;
  initialStaffNotes: string;
}) {
  const router = useRouter();
  const [staffNotes, setStaffNotes] = React.useState(initialStaffNotes);
  const [note, setNote] = React.useState("");
  const [deliveryText, setDeliveryText] = React.useState("");
  const [files, setFiles] = React.useState<FileList | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function submitAction(action: "claim" | "complete" | "fail") {
    if (action === "fail" && !note.trim()) {
      toast.error("Please enter a reason before rejecting/failing a job.");
      return;
    }

    setLoading(true);
    try {
      const fd = new FormData();
      fd.set("action", action);
      fd.set("note", note);
      fd.set("staffNotes", staffNotes);
      if (deliveryText.trim()) fd.set("deliveryText", deliveryText.trim());
      if (files) {
        for (let i = 0; i < files.length; i += 1) {
          fd.append("resultFiles", files[i]);
        }
      }

      const res = await fetch(`/api/staff/orders/${orderId}`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Action failed");
        return;
      }

      toast.success(
        action === "complete"
          ? "Job marked completed & customer notified!"
          : action === "fail"
            ? "Job failed & wallet refunded automatically."
            : "Job claimed / moved to processing!"
      );
      setNote("");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  const terminal = currentStatus === "completed" || currentStatus === "refunded";

  return (
    <Card>
      <CardHeader>
        <CardTitle>Staff Fulfilment Actions</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="staff-notes">Staff / Customer Note</Label>
          <Textarea
            id="staff-notes"
            placeholder="Instructions, tracking updates, or confirmation details..."
            value={staffNotes}
            onChange={(e) => setStaffNotes(e.target.value)}
            disabled={terminal}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="delivery-text">
            Delivered Text / Retrieved Code / Reference (Optional)
          </Label>
          <Input
            id="delivery-text"
            placeholder="e.g. Retrieved Profile Code: 5509182736"
            value={deliveryText}
            onChange={(e) => setDeliveryText(e.target.value)}
            disabled={terminal}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="result-files">
            Upload Result Files (PDF / JPG / PNG / WebP)
          </Label>
          <Input
            id="result-files"
            type="file"
            multiple
            accept="application/pdf,image/jpeg,image/png,image/webp"
            onChange={(e) => setFiles(e.target.files)}
            disabled={terminal}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="status-note">
            Status Update / Rejection Reason
          </Label>
          <Input
            id="status-note"
            placeholder="Required if failing/refunding; optional otherwise"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            disabled={terminal}
          />
        </div>

        {!terminal ? (
          <div className="flex flex-wrap gap-3 pt-2">
            {currentStatus === "submitted" && (
              <Button
                type="button"
                variant="outline"
                disabled={loading}
                onClick={() => submitAction("claim")}
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
                Claim &amp; Mark Processing
              </Button>
            )}
            <Button
              type="button"
              disabled={loading}
              onClick={() => submitAction("complete")}
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              Upload &amp; Mark Completed
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={loading}
              onClick={() => submitAction("fail")}
            >
              <XCircle className="h-4 w-4" /> Fail &amp; Auto-Refund
            </Button>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            This job is finalized ({currentStatus}).
          </p>
        )}
      </CardContent>
    </Card>
  );
}
