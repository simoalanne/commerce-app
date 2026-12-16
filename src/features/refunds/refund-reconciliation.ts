import { and, eq, inArray } from "drizzle-orm";

import { enqueueSearchIndexUpdate, restockProductStock } from "@/features/checkout/stock.ts";
import { enqueueWebhookEvent } from "@/features/webhooks/enqueue-webhook-event.ts";
import type { AppDeps } from "@/server/context.ts";
import type { Db } from "@/server/db/client.ts";
import { refundTable } from "@/server/db/schema.ts";
import type { EnqueueJob } from "@/server/jobs/queue.ts";
import { logger } from "@/server/logger.ts";
import type { PaymentProviderName } from "@/server/payments/provider.ts";

/** What a provider reports about a refund. The caller has verified it is genuine. */
export type RefundEvent = {
  provider: PaymentProviderName;
  refundId: number | null;
  refundKey: string | null;
  providerRefundId: string | null;
  amountCents: number;
  result: "succeeded" | "failed";
};

const unsettled = (refundId: number) =>
  and(
    eq(refundTable.id, refundId),
    inArray(refundTable.status, ["PENDING", "PROCESSING", "REQUIRES_MANUAL_REVIEW"]),
  );

/** Applies a refund event. Repeated events change nothing. */
export const reconcileRefund = async (
  event: RefundEvent,
  { db, jobQueue }: Pick<AppDeps, "db" | "jobQueue">,
) => {
  const { refundId, refundKey, providerRefundId, amountCents, result } = event;
  const log = (level: "info" | "error", message: string, details = {}) =>
    logger.log(level, message, { tag: "refund-reconciliation", ...event, ...details });

  await db.transaction(async (tx) => {
    const matches = [
      ...(providerRefundId ? [{ providerRefundId }] : []),
      ...(refundId ? [{ id: refundId }] : []),
      ...(refundKey ? [{ idempotencyKey: refundKey }] : []),
    ];
    // An empty OR throws in Drizzle; with nothing to match, there is no refund.
    const refund =
      matches.length === 0
        ? undefined
        : await tx.query.refund.findFirst({
            where: { OR: matches },
            columns: { id: true, status: true, totalAmountCents: true },
          });
    if (!refund) {
      log("error", "Refund event for a refund that does not exist");
      return;
    }

    if (refund.totalAmountCents !== amountCents) {
      log("error", "Refund event amount does not match the refund", {
        expectedAmountCents: refund.totalAmountCents,
      });
    }

    const settled = await tx
      .update(refundTable)
      .set({
        ...(providerRefundId ? { providerRefundId } : {}),
        ...(result === "succeeded"
          ? { status: "SUCCEEDED" }
          : {
              status: "FAILED",
              failureReason: "Payment provider refund callback reported failure",
            }),
      })
      .where(unsettled(refund.id))
      .returning({ id: refundTable.id });
    if (settled.length === 0) {
      log("info", "Ignored a repeated refund event", { status: refund.status });
      return;
    }

    if (result === "succeeded") {
      await completeRefund(tx, (job) => jobQueue.enqueue(tx, job), refund.id);
    }
  });
};

/** What happens once when a refund succeeds: restock, email, webhooks. */
export const completeRefund = async (tx: Db, enqueueJob: EnqueueJob, refundId: number) => {
  const restocked = (
    await tx.query.refundItem.findMany({
      where: { refundId, restockQuantity: { gt: 0 } },
      columns: { restockQuantity: true },
      with: { orderItem: { columns: { productId: true } } },
    })
  ).map(({ orderItem, restockQuantity }) => ({
    productId: orderItem.productId,
    quantity: restockQuantity,
  }));

  await restockProductStock({ items: restocked, transaction: tx });
  await enqueueSearchIndexUpdate(enqueueJob, restocked);
  await enqueueJob({ type: "sendOrderRefundedEmail", payload: { refundId } });
  await enqueueWebhookEvent(tx, enqueueJob, { event: "order.refunded", refundId });
};
