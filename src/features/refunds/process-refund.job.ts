import { and, eq } from "drizzle-orm";

import type { AppDeps } from "@/server/context.ts";
import { refundTable } from "@/server/db/schema.ts";
import { logger } from "@/server/logger.ts";
import { getPaymentProvider } from "@/server/payments/provider.ts";

import { completeRefund } from "./refund-reconciliation.ts";

/** Asks the payment provider to refund. Enqueued without retries: a repeat could refund twice. */
export const processRefund = async (
  { refundId }: { refundId: number },
  { db, jobQueue, payments }: Pick<AppDeps, "db" | "jobQueue" | "payments">,
) => {
  const [refund] = await db
    .update(refundTable)
    .set({ status: "PROCESSING" })
    .where(and(eq(refundTable.id, refundId), eq(refundTable.status, "PENDING")))
    .returning();
  if (!refund) {
    logger.info("Skipped a refund that is not pending", { tag: "process-refund", refundId });
    return;
  }

  const order = await db.query.order.findFirst({
    where: { id: refund.orderId },
    columns: { paymentId: true, paymentProvider: true, orderDetails: true },
  });
  if (!order?.paymentId) throw new Error(`Order of refund ${refundId} has no payment`);

  const result = await getPaymentProvider(payments, order.paymentProvider).refundPayment({
    paymentId: order.paymentId,
    amountCents: refund.totalAmountCents,
    receiptEmail: order.orderDetails.customer.email,
    refundId,
    refundKey: refund.idempotencyKey,
  });

  switch (result.status) {
    case "failed":
    case "requires_manual_review":
      await db
        .update(refundTable)
        .set({
          status: result.status === "failed" ? "FAILED" : "REQUIRES_MANUAL_REVIEW",
          failureReason: result.reason,
        })
        .where(and(eq(refundTable.id, refundId), eq(refundTable.status, "PROCESSING")));
      return;

    // The provider's callback settles it.
    case "pending":
      await db
        .update(refundTable)
        .set({ providerRefundId: result.refundId })
        .where(eq(refundTable.id, refundId));
      return;

    case "succeeded":
      await db.transaction(async (tx) => {
        const settled = await tx
          .update(refundTable)
          .set({ status: "SUCCEEDED", providerRefundId: result.refundId })
          // The callback may have been faster.
          .where(and(eq(refundTable.id, refundId), eq(refundTable.status, "PROCESSING")))
          .returning({ id: refundTable.id });
        if (settled.length === 0) return;

        await completeRefund(tx, (job) => jobQueue.enqueue(tx, job), refundId);
      });
  }
};
