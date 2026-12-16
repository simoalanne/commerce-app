import type { RelevantOrder } from "@/features/orders/relevant-orders.ts";

const REFUNDABLE_STATUSES = ["PAID", "SHIPPED"] as const;

const sum = (amounts: number[]) => amounts.reduce((total, amount) => total + amount, 0);

const pendingRefundStatuses = ["PENDING", "PROCESSING"] as const;

/** How much of an order is refunded, pending and still refundable. */
export const buildOrderRefundSummary = (order: RelevantOrder) => {
  const succeededRefunds = order.refunds.filter((refund) => refund.status === "SUCCEEDED");
  const pendingRefunds = order.refunds.filter((refund) =>
    pendingRefundStatuses.includes(refund.status as (typeof pendingRefundStatuses)[number]),
  );
  const originalAmountCents = order.chargedTotalCents;
  const refundedAmountCents = sum(succeededRefunds.map((refund) => refund.totalAmountCents));
  const pendingAmountCents = sum(pendingRefunds.map((refund) => refund.totalAmountCents));
  const requiresManualReview = order.refunds.some(
    (refund) => refund.status === "REQUIRES_MANUAL_REVIEW",
  );
  const isFullyRefunded = refundedAmountCents >= originalAmountCents;
  const hasPendingFullRefund =
    pendingAmountCents > 0 && refundedAmountCents + pendingAmountCents >= originalAmountCents;
  const status:
    | "REFUND_REQUIRES_MANUAL_REVIEW"
    | "REFUND_PENDING"
    | "FULLY_REFUNDED"
    | "PARTIALLY_REFUNDED"
    | "NONE" = requiresManualReview
    ? "REFUND_REQUIRES_MANUAL_REVIEW"
    : pendingAmountCents > 0
      ? "REFUND_PENDING"
      : isFullyRefunded
        ? "FULLY_REFUNDED"
        : refundedAmountCents > 0
          ? "PARTIALLY_REFUNDED"
          : "NONE";

  return {
    status,
    succeededCount: succeededRefunds.length,
    pendingCount: pendingRefunds.length,
    refundedAmountCents,
    pendingAmountCents,
    refundableAmountCents: Math.max(
      0,
      originalAmountCents - refundedAmountCents - pendingAmountCents,
    ),
    isFullyRefunded,
    hasPendingFullRefund,
  };
};

/** Whether a refund can be made now, and how much of each item is left to refund. */
export const buildOrderRefundability = (order: RelevantOrder) => {
  const succeededRefunds = order.refunds.filter((refund) => refund.status === "SUCCEEDED");
  const pendingRefund = order.refunds.find((refund) =>
    pendingRefundStatuses.includes(refund.status as (typeof pendingRefundStatuses)[number]),
  );

  const refundedQuantityByOrderItemId = new Map<number, number>();
  const refundedAmountCentsByOrderItemId = new Map<number, number>();

  for (const refund of succeededRefunds) {
    for (const refundItem of refund.refundItems) {
      if (refundItem.quantity != null) {
        refundedQuantityByOrderItemId.set(
          refundItem.orderItemId,
          (refundedQuantityByOrderItemId.get(refundItem.orderItemId) ?? 0) + refundItem.quantity,
        );
      }

      refundedAmountCentsByOrderItemId.set(
        refundItem.orderItemId,
        (refundedAmountCentsByOrderItemId.get(refundItem.orderItemId) ?? 0) +
          refundItem.amountCents,
      );
    }
  }

  const items = order.orderItems.map((item) => {
    const originalAmountCents = item.unitSalesPriceCents * item.quantity;
    const refundedAmountCents = refundedAmountCentsByOrderItemId.get(item.id) ?? 0;
    const refundedQuantity = refundedQuantityByOrderItemId.get(item.id) ?? 0;

    return {
      orderItemId: item.id,
      originalAmountCents,
      refundedAmountCents,
      refundableAmountCents: Math.max(0, originalAmountCents - refundedAmountCents),
      refundedQuantity,
      refundableQuantity: Math.max(0, item.quantity - refundedQuantity),
    };
  });

  const hasRefundableTarget = items.some(
    (item) => item.refundableQuantity > 0 && item.refundableAmountCents > 0,
  );

  const blockedReason:
    | "REFUND_ALREADY_PENDING"
    | "ORDER_NOT_REFUNDABLE"
    | "MISSING_PAYMENT"
    | "NOTHING_REFUNDABLE"
    | undefined = pendingRefund
    ? "REFUND_ALREADY_PENDING"
    : !REFUNDABLE_STATUSES.includes(order.status as (typeof REFUNDABLE_STATUSES)[number])
      ? "ORDER_NOT_REFUNDABLE"
      : !order.paymentId
        ? "MISSING_PAYMENT"
        : !hasRefundableTarget
          ? "NOTHING_REFUNDABLE"
          : undefined;

  return {
    canCreateRefund: blockedReason == null,
    blockedReason,
    pendingRefund: pendingRefund
      ? {
          id: pendingRefund.id,
          totalAmountCents: pendingRefund.totalAmountCents,
          createdAt: pendingRefund.createdAt,
        }
      : undefined,
    items,
  };
};
