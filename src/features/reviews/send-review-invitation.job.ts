import { getSettings } from "@/features/settings/settings.ts";
import type { AppDeps } from "@/server/context.ts";
import { logger } from "@/server/logger.ts";
import { orderPageUrl } from "@/server/payments/return-urls.ts";

import { renderOrderReviewInvitationEmail } from "./emails/review-invitation.tsx";

// Off by default (settings.reviewInvitationDelaySeconds): the store has no
// review page yet, and the link opens only in the browser that bought.
export const sendOrderReviewInvitationEmail = async (
  { orderId }: { orderId: number },
  { db, env, email }: AppDeps,
) => {
  const order = await db.query.order.findFirst({
    where: { id: orderId },
    columns: { status: true, preferredLocale: true, orderDetails: true },
  });
  if (!order) throw new Error(`Order ${orderId} not found`);
  if (order.status !== "SHIPPED") {
    logger.warn("Skipped the review invitation of an order that has not shipped", {
      tag: "review-invitation",
      orderId,
      status: order.status,
    });
    return;
  }

  const settings = await getSettings(db);
  const { name: recipientName, email: recipientEmail } = order.orderDetails.customer;
  const content = await renderOrderReviewInvitationEmail(
    {
      orderId,
      recipientName,
      reviewUrl: orderPageUrl(env.PUBLIC_URL, orderId),
      locale: order.preferredLocale,
    },
    settings,
  );

  await email.sendEmail({
    to: { email: recipientEmail, name: recipientName },
    fromName: settings.storeName,
    replyTo: settings.contactEmail,
    ...content,
    tags: [
      { name: "event", value: "order.shipped" },
      { name: "template", value: "order-review-invitation" },
    ],
    idempotencyKey: `order-review-invitation-${orderId}`,
  });
};
