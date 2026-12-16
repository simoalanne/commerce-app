import { and, eq, sql } from "drizzle-orm";

import { getSettings } from "@/features/settings/settings.ts";
import { enqueueWebhookEvent } from "@/features/webhooks/enqueue-webhook-event.ts";
import type { AppDeps } from "@/server/context.ts";
import type { Db } from "@/server/db/client.ts";
import { orderItemTable, orderTable, promotionCodeTable } from "@/server/db/schema.ts";
import type { EnqueueJob } from "@/server/jobs/queue.ts";
import { logger } from "@/server/logger.ts";
import type { PaymentProviderName } from "@/server/payments/provider.ts";

import {
  commitAsMuchStockAsPossible,
  commitReservedStock,
  enqueueSearchIndexUpdate,
  releaseReservedStock,
} from "./stock.ts";

type ReconciliationDeps = Pick<AppDeps, "db" | "jobQueue">;

/** What a provider reports about a payment. The caller has verified it is genuine. */
export type PaymentEvent = {
  provider: PaymentProviderName;
  orderId: number;
  paymentId: string | null;
  result: "paid" | "canceled";
};

export type ReconciliationOutcome =
  /** A pending order became paid, and its reserved stock was committed. */
  | "paid"
  /** A pending order expired, and its reserved stock was released. */
  | "canceled"
  /** Money arrived for an expired order, which became paid after all. */
  | "recovered"
  /** The order was already settled: a repeated or outdated event. */
  | "ignored"
  /** The event is for an unknown order or another payment. Nothing changed. */
  | "rejected";

const findOrderItems = (tx: Db, orderId: number) =>
  tx.query.orderItem.findMany({
    where: { orderId },
    columns: { id: true, sku: true, quantity: true, productId: true },
  });

// What happens once when an order becomes paid, whichever way it got there.
const completePaidOrder = async (
  tx: Db,
  enqueueJob: EnqueueJob,
  { orderId, promoCode }: { orderId: number; promoCode: string | null },
) => {
  if (promoCode) {
    await tx
      .update(promotionCodeTable)
      .set({ timesUsed: sql`${promotionCodeTable.timesUsed} + 1` })
      .where(eq(promotionCodeTable.code, promoCode));
  }

  const settings = await getSettings(tx);
  await enqueueJob({ type: "sendOrderConfirmationEmail", payload: { orderId } });
  await enqueueJob({ type: "sendNewOrderNotificationEmail", payload: { orderId } });
  await enqueueJob({
    type: "shipOrder",
    payload: { orderId },
    options: { startAfter: settings.orderShipDelaySeconds },
  });
  await enqueueWebhookEvent(tx, enqueueJob, { event: "order.paid", orderId });
};

// The order lost its reservation when it expired, so take what is left and
// record the rest for someone to resolve.
const commitStockOfExpiredOrder = async (tx: Db, orderId: number) => {
  const items = await findOrderItems(tx, orderId);
  const shortfalls = await commitAsMuchStockAsPossible({ items, transaction: tx });

  for (const { sku, uncommittedQuantity } of shortfalls) {
    await tx
      .update(orderItemTable)
      .set({ uncommittedQuantity })
      .where(and(eq(orderItemTable.orderId, orderId), eq(orderItemTable.sku, sku)));
  }
  return { items, shortfalls };
};

/**
 * Applies a payment event to its order. Safe to call any number of times, in
 * any order and concurrently: the order row is locked, and each event either
 * moves the order forward once or changes nothing.
 *
 * - paid: PENDING → PAID, or EXPIRED → PAID when the money arrives late
 * - canceled: PENDING → EXPIRED
 */
export const reconcilePayment = async (
  event: PaymentEvent,
  { db, jobQueue }: ReconciliationDeps,
): Promise<ReconciliationOutcome> => {
  const { provider, orderId, paymentId, result } = event;
  const log = (level: "info" | "warn" | "error", message: string, details = {}) =>
    logger.log(level, message, { tag: "payment-reconciliation", ...event, ...details });

  return db.transaction(async (tx) => {
    const enqueueJob: EnqueueJob = (job) => jobQueue.enqueue(tx, job);

    const [order] = await tx
      .select({
        status: orderTable.status,
        paymentId: orderTable.paymentId,
        paymentProvider: orderTable.paymentProvider,
        appliedPromoCode: orderTable.appliedPromoCode,
      })
      .from(orderTable)
      .where(eq(orderTable.id, orderId))
      .for("update");

    if (!order) {
      log("error", "Payment event for an order that does not exist");
      return "rejected";
    }
    // An order has no payment ID until its payment is created; then only that
    // payment may settle it.
    if (
      order.paymentProvider !== provider ||
      (order.paymentId !== null && order.paymentId !== paymentId)
    ) {
      log("error", "Payment event does not match the order's payment", {
        expectedProvider: order.paymentProvider,
        expectedPaymentId: order.paymentId,
      });
      return "rejected";
    }

    if (result === "canceled") {
      if (order.status !== "PENDING") {
        log("info", "Ignored a cancellation of a settled order", { status: order.status });
        return "ignored";
      }
      await tx
        .update(orderTable)
        .set({ status: "EXPIRED", paymentId })
        .where(eq(orderTable.id, orderId));
      const items = await findOrderItems(tx, orderId);
      await releaseReservedStock({ items, transaction: tx });
      await enqueueSearchIndexUpdate(enqueueJob, items);
      return "canceled";
    }

    if (order.status !== "PENDING" && order.status !== "EXPIRED") {
      log("info", "Ignored a repeated payment of a settled order", { status: order.status });
      return "ignored";
    }

    await tx
      .update(orderTable)
      .set({ status: "PAID", paymentId, paidAt: sql`now()` })
      .where(eq(orderTable.id, orderId));
    await completePaidOrder(tx, enqueueJob, { orderId, promoCode: order.appliedPromoCode });

    if (order.status === "EXPIRED") {
      const { items, shortfalls } = await commitStockOfExpiredOrder(tx, orderId);
      await enqueueSearchIndexUpdate(enqueueJob, items);
      log("warn", "Recovered an expired order that was paid late", { shortfalls });
      return "recovered";
    }

    await commitReservedStock({ items: await findOrderItems(tx, orderId), transaction: tx });
    return "paid";
  });
};
