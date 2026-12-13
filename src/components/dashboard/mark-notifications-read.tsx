"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

export function MarkNotificationsReadButton() {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  async function markRead() {
    setBusy(true);
    try {
      await fetch("/api/notifications", { method: "PATCH" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button type="button" variant="ghost" size="sm" onClick={markRead} disabled={busy}>
      <CheckCheck className="h-4 w-4" /> Mark all read
    </Button>
  );
}
