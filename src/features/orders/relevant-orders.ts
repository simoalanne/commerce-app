import { RouteError } from "@better-rest/server";

import { FIRST_LINKED_IMAGE_SELECT } from "@/features/catalog/image-url.ts";
import { type RelevantOrderStatus, relevantOrderStatuses } from "@/features/orders/order-status.ts";
import type { Db } from "@/server/db/client.ts";

const relevantOrderWith = {
  orderItems: {
    orderBy: {
      id: "asc",
    },
    with: {
      product: {
        columns: {
          id: true,
          name: true,
        },
        with: { images: FIRST_LINKED_IMAGE_SELECT },
      },
      vendor: {
        columns: {
          id: true,
          name: true,
        },
        with: { images: FIRST_LINKED_IMAGE_SELECT },
      },
    },
  },
  reviews: {
    columns: {
      id: true,
    },
    limit: 1,
  },
  refunds: {
    columns: {
      id: true,
      status: true,
      totalAmountCents: true,
      createdAt: true,
    },
    with: {
      refundItems: {
        columns: {
          orderItemId: true,
          quantity: true,
          amountCents: true,
        },
      },
    },
  },
} as const;

const findOrderRows = (
  db: Db,
  where: { orderId?: number; customerId?: number; onlyRelevant?: boolean },
) =>
  db.query.order.findMany({
    where: {
      ...(where.orderId != null && { id: where.orderId }),
      ...(where.customerId != null && { customerId: where.customerId }),
      ...(where.onlyRelevant && { status: { in: [...relevantOrderStatuses] } }),
    },
    orderBy: { createdAt: "desc" },
    with: relevantOrderWith,
  });

type OrderRow = Awaited<ReturnType<typeof findOrderRows>>[number];

const addRefundSummary = (order: OrderRow) => {
  const succeededRefunds = order.refunds.filter((refund) => refund.status === "SUCCEEDED");
  const refundedQuantityByOrderItemId = new Map<number, number>();

  for (const refund of succeededRefunds) {
    for (const refundItem of refund.refundItems) {
      if (refundItem.quantity == null) {
        continue;
      }

      refundedQuantityByOrderItemId.set(
        refundItem.orderItemId,
        (refundedQuantityByOrderItemId.get(refundItem.orderItemId) ?? 0) + refundItem.quantity,
      );
    }
  }

  const refundedCents = succeededRefunds.reduce(
    (total, refund) => total + refund.totalAmountCents,
    0,
  );
  const refundReceipts = succeededRefunds.map((refund) => ({
    refundId: refund.id,
    number: `RR-${refund.id}`,
    createdAt: refund.createdAt,
    totalCents: refund.totalAmountCents,
  }));

  return {
    ...order,
    refundSummary: {
      refundedCents: refundedCents > 0 ? refundedCents : null,
      refundedQuantityByOrderItemId,
    },
    refundReceipts,
    hasSubmittedReview: order.reviews.length > 0,
  };
};

export type OrderWithItems = ReturnType<typeof addRefundSummary>;

/** An order that was paid, whatever happened to it later. */
export type RelevantOrder = OrderWithItems & { status: RelevantOrderStatus };

const toRelevantOrder = (order: OrderRow): RelevantOrder => ({
  ...addRefundSummary(order),
  // The query selects only these.
  status: order.status as RelevantOrderStatus,
});

export const buildOrderPricing = (order: OrderWithItems) => ({
  itemsSubtotalCents: order.itemsSubtotalCents,
  itemsDiscountCents: order.itemsDiscountCents > 0 ? order.itemsDiscountCents : null,
  discountedItemsSubtotalCents:
    order.itemsDiscountCents > 0 ? order.itemsSubtotalCents - order.itemsDiscountCents : null,
  chargedTotalCents: order.chargedTotalCents,
  vatRate: order.vatRate,
  includedVatCents: order.includedVatCents,
  refundedCents: order.refundSummary.refundedCents,
});

export const findRelevantOrders = async (db: Db, { customerId }: { customerId?: number } = {}) =>
  (await findOrderRows(db, { customerId, onlyRelevant: true })).map(toRelevantOrder);

/** One paid order, or a NOT_FOUND error. */
export const findRelevantOrderById = async (db: Db, { orderId }: { orderId: number }) => {
  const [order] = await findOrderRows(db, { orderId, onlyRelevant: true });
  if (!order) throw new RouteError("NOT_FOUND", { status: 404 });
  return toRelevantOrder(order);
};

/** One order in any state, or a NOT_FOUND error. */
export const findOrderById = async (db: Db, { orderId }: { orderId: number }) => {
  const [order] = await findOrderRows(db, { orderId });
  if (!order) throw new RouteError("NOT_FOUND", { status: 404 });
  return addRefundSummary(order);
};
