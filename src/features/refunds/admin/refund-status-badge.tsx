import type { InferClientResponse } from "@better-rest/core";

import { Badge } from "@/components/shadcn/badge";
import type { adminApi } from "@/lib/admin-api.ts";

type RefundSummary = InferClientResponse<
  typeof adminApi.orders.getById.fetch
>["body"]["refundSummary"];

const labels = {
  REFUND_PENDING: "Refund pending",
  REFUND_REQUIRES_MANUAL_REVIEW: "Refund requires review",
  PARTIALLY_REFUNDED: "Partially refunded",
  FULLY_REFUNDED: "Fully refunded",
} satisfies Record<Exclude<RefundSummary["status"], "NONE">, string>;

const variants = {
  REFUND_PENDING: "outline",
  REFUND_REQUIRES_MANUAL_REVIEW: "destructive",
  PARTIALLY_REFUNDED: "secondary",
  FULLY_REFUNDED: "destructive",
} satisfies Record<
  Exclude<RefundSummary["status"], "NONE">,
  "outline" | "secondary" | "destructive"
>;

export function RefundStatusBadge({ refundSummary }: { refundSummary: RefundSummary }) {
  if (refundSummary.status === "NONE") return null;

  return <Badge variant={variants[refundSummary.status]}>{labels[refundSummary.status]}</Badge>;
}
