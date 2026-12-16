import { and, eq } from "drizzle-orm";

import { enqueueSearchIndexUpdate, releaseReservedStock } from "@/features/checkout/stock.ts";
import type { AppDeps } from "@/server/context.ts";
import { orderTable } from "@/server/db/schema.ts";
import { logger } from "@/server/logger.ts";

/** Runs when an order's reservation ends. Orders settled meanwhile are left alone. */
export const expirePendingOrder = async (
  { orderId }: { orderId: number },
  { db, jobQueue }: Pick<AppDeps, "db" | "jobQueue">,
) => {
  const expired = await db.transaction(async (tx) => {
    const [order] = await tx
      .update(orderTable)
      .set({ status: "EXPIRED" })
      .where(and(eq(orderTable.id, orderId), eq(orderTable.status, "PENDING")))
      .returning({ id: orderTable.id });
    if (!order) return false;

    const items = await tx.query.orderItem.findMany({
      where: { orderId },
      columns: { sku: true, quantity: true, productId: true },
    });
    await releaseReservedStock({ items, transaction: tx });
    await enqueueSearchIndexUpdate((job) => jobQueue.enqueue(tx, job), items);
    return true;
  });

  if (expired) logger.info("Pending order expired", { tag: "expire-pending-order", orderId });
};
