import { getSettings } from "@/features/settings/settings.ts";
import type { AppDeps } from "@/server/context.ts";

import { renderOrderConfirmationEmail } from "./emails/order-confirmation.tsx";
import { generateOrderInvoicePdf } from "./invoice-pdf.ts";
import { buildOrderPaidPayload } from "./order-paid-payload.ts";

export const sendOrderConfirmationEmail = async (
  { orderId }: { orderId: number },
  deps: AppDeps,
) => {
  const settings = await getSettings(deps.db);
  const payload = await buildOrderPaidPayload(deps, orderId);
  const email = await renderOrderConfirmationEmail(payload, settings);
  const invoice = await generateOrderInvoicePdf(deps.db, { orderId });

  await deps.email.sendEmail({
    to: { email: payload.recipientEmail, name: payload.recipientName },
    fromName: settings.storeName,
    replyTo: settings.contactEmail,
    ...email,
    tags: [
      { name: "event", value: "order.paid" },
      { name: "template", value: "order-confirmation" },
    ],
    attachments: [{ filename: invoice.filename, content: Buffer.from(invoice.body) }],
    idempotencyKey: `order-confirmation-${orderId}`,
  });
};
