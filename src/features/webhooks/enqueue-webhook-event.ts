import type { Db } from "@/server/db/client.ts";
import type { EnqueueJob } from "@/server/jobs/queue.ts";

type WebhookEvent =
  | { event: "order.paid"; orderId: number }
  | { event: "order.refunded"; refundId: number };

/** Enqueues one delivery per subscriber, so a failing one is retried alone. */
export const enqueueWebhookEvent = async (tx: Db, enqueueJob: EnqueueJob, event: WebhookEvent) => {
  const subscribers = await tx.query.webhookSubscription.findMany({
    where: { event: event.event },
    columns: { url: true },
  });

  for (const { url } of subscribers) {
    if (event.event === "order.paid") {
      await enqueueJob({
        type: "deliverOrderPaidWebhookEvent",
        payload: { orderId: event.orderId, url },
      });
    } else {
      await enqueueJob({
        type: "deliverOrderRefundedWebhookEvent",
        payload: { refundId: event.refundId, url },
      });
    }
  }
};
