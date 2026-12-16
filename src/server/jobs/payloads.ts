import * as z from "zod";

const id = z.int().positive();
const orderJob = z.object({ orderId: id });
const refundJob = z.object({ refundId: id });

/** Every job type and the payload it takes. Each one is a pg-boss queue. */
export const jobPayloads = {
  sendNewOrderNotificationEmail: orderJob,
  sendOrderConfirmationEmail: orderJob,
  sendOrderReviewInvitationEmail: orderJob,
  sendOrderRefundedEmail: refundJob,
  expirePendingOrder: orderJob,
  shipOrder: orderJob,
  processRefund: refundJob,
  invalidateSearchIndex: z.object({ productIds: z.array(z.int()) }),
  deliverOrderPaidWebhookEvent: z.object({ orderId: id, url: z.url() }),
  deliverOrderRefundedWebhookEvent: z.object({ refundId: id, url: z.url() }),
  resetDemo: z.object({}),
};

export type JobType = keyof typeof jobPayloads;

export type JobPayload<T extends JobType> = z.output<(typeof jobPayloads)[T]>;
