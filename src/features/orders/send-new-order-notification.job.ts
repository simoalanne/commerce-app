import { getSettings } from "@/features/settings/settings.ts";
import type { AppDeps } from "@/server/context.ts";

import { renderNewOrderNotificationEmail } from "./emails/new-order-notification.tsx";
import { buildOrderPaidPayload } from "./order-paid-payload.ts";

/** Tells the company about a paid order, when switched on in the settings. */
export const sendNewOrderNotificationEmail = async (
  { orderId }: { orderId: number },
  deps: AppDeps,
) => {
  const settings = await getSettings(deps.db);
  if (!settings.notifyNewOrders) return;

  const order = await buildOrderPaidPayload(deps, orderId);
  const email = await renderNewOrderNotificationEmail(
    {
      orderId,
      placedAt: order.placedAt,
      customer: { name: order.recipientName, email: order.recipientEmail, phone: null },
      shippingAddress: order.shippingAddress,
      items: order.items,
      subtotalCents: order.subtotalCents,
      totalCents: order.totalCents,
      adminOrdersUrl: new URL("/admin/orders", deps.env.PUBLIC_URL).toString(),
    },
    settings,
  );

  await deps.email.sendEmail({
    to: { email: settings.contactEmail, name: settings.storeName },
    fromName: settings.storeName,
    ...email,
    tags: [
      { name: "event", value: "order.paid" },
      { name: "template", value: "new-order-notification" },
    ],
    idempotencyKey: `new-order-notification-${orderId}`,
  });
};
