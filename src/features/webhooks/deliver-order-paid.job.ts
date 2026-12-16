import { buildOrderPaidPayload } from "@/features/orders/order-paid-payload.ts";
import type { AppDeps } from "@/server/context.ts";

import { postWebhook } from "./post-webhook.ts";

export const deliverOrderPaidWebhookEvent = async (
  { orderId, url }: { orderId: number; url: string },
  deps: AppDeps,
) => postWebhook(url, "order.paid", await buildOrderPaidPayload(deps, orderId));
