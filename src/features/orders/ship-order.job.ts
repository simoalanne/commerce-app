import { and, eq } from "drizzle-orm";

import { getSettings } from "@/features/settings/settings.ts";
import type { AppDeps } from "@/server/context.ts";
import { orderTable } from "@/server/db/schema.ts";
import { logger } from "@/server/logger.ts";

// Stands in for fulfilment until the store models shipping: a paid order
// counts as shipped once this runs, `orderShipDelaySeconds` after payment.
export const shipOrder = async (
  { orderId }: { orderId: number },
  { db, jobQueue }: Pick<AppDeps, "db" | "jobQueue">,
) => {
  const shipped = await db.transaction(async (tx) => {
    const [order] = await tx
      .update(orderTable)
      .set({ status: "SHIPPED" })
      .where(and(eq(orderTable.id, orderId), eq(orderTable.status, "PAID")))
      .returning({ id: orderTable.id });
    if (!order) return false;

    const { reviewInvitationDelaySeconds } = await getSettings(tx);
    if (reviewInvitationDelaySeconds !== null) {
      await jobQueue.enqueue(tx, {
        type: "sendOrderReviewInvitationEmail",
        payload: { orderId },
        options: { startAfter: reviewInvitationDelaySeconds },
      });
    }
    return true;
  });

  if (shipped) logger.info("Order shipped", { tag: "ship-order", orderId });
};
