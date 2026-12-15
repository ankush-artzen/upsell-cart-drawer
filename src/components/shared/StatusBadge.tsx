"use client";

import { Badge } from "@shopify/polaris";

export default function StatusBadge({ status }: { status: string }) {
  const tone =
    status === "active"
      ? "success"
      : status === "paused"
        ? "warning"
        : status === "pending"
          ? "attention"
          : "info";

  return <Badge tone={tone}>{status}</Badge>;
}
