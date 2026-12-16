import { getSettings } from "@/features/settings/settings.ts";
import type { AppDeps } from "@/server/context.ts";

import { renderOrderRefundedEmail } from "./emails/order-refunded.tsx";
import { buildOrderRefundedPayload } from "./order-refunded-payload.ts";
import { generateRefundReceiptPdf } from "./refund-receipt-pdf.ts";

export const sendOrderRefundedEmail = async ({ refundId }: { refundId: number }, deps: AppDeps) => {
  const settings = await getSettings(deps.db);
  const payload = await buildOrderRefundedPayload(deps, refundId);
  const email = await renderOrderRefundedEmail(payload, settings);
  const receipt = await generateRefundReceiptPdf(deps.db, { refundId, locale: payload.locale });

  await deps.email.sendEmail({
    to: { email: payload.recipientEmail, name: payload.recipientName },
    fromName: settings.storeName,
    replyTo: settings.contactEmail,
    ...email,
    tags: [
      { name: "event", value: "order.refunded" },
      { name: "template", value: "order-refunded-confirmation" },
    ],
    attachments: [{ filename: receipt.filename, content: Buffer.from(receipt.body) }],
    idempotencyKey: `order-refunded-confirmation-${refundId}`,
  });
};
