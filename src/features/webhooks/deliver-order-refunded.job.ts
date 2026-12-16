import { buildOrderRefundedPayload } from "@/features/refunds/order-refunded-payload.ts";
import type { AppDeps } from "@/server/context.ts";

import { postWebhook } from "./post-webhook.ts";

export const deliverOrderRefundedWebhookEvent = async (
  { refundId, url }: { refundId: number; url: string },
  deps: AppDeps,
) => postWebhook(url, "order.refunded", await buildOrderRefundedPayload(deps, refundId));
