import { resetDemo } from "@/features/demo/reset-demo.job.ts";
import { expirePendingOrder } from "@/features/orders/expire-pending-order.job.ts";
import { sendNewOrderNotificationEmail } from "@/features/orders/send-new-order-notification.job.ts";
import { sendOrderConfirmationEmail } from "@/features/orders/send-order-confirmation.job.ts";
import { shipOrder } from "@/features/orders/ship-order.job.ts";
import { processRefund } from "@/features/refunds/process-refund.job.ts";
import { sendOrderRefundedEmail } from "@/features/refunds/send-order-refunded.job.ts";
import { sendOrderReviewInvitationEmail } from "@/features/reviews/send-review-invitation.job.ts";
import { deliverOrderPaidWebhookEvent } from "@/features/webhooks/deliver-order-paid.job.ts";
import { deliverOrderRefundedWebhookEvent } from "@/features/webhooks/deliver-order-refunded.job.ts";
import type { AppDeps } from "@/server/context.ts";

import type { JobPayload, JobType } from "./payloads.ts";

type JobHandlers = {
  [T in JobType]: (payload: JobPayload<T>, deps: AppDeps) => Promise<void>;
};

export const jobHandlers: JobHandlers = {
  sendNewOrderNotificationEmail,
  sendOrderConfirmationEmail,
  sendOrderReviewInvitationEmail,
  sendOrderRefundedEmail,
  expirePendingOrder,
  shipOrder,
  processRefund,
  invalidateSearchIndex: ({ productIds }, { search }) => search.invalidateIndex({ productIds }),
  deliverOrderPaidWebhookEvent,
  deliverOrderRefundedWebhookEvent,
  resetDemo,
};
