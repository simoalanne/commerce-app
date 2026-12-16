import { eq, sql } from "drizzle-orm";

import { shipOrder } from "@/features/orders/ship-order.job.ts";
import { getSettings } from "@/features/settings/settings.ts";
import { orderTable, storeSettingsTable } from "@/server/db/schema.ts";
import { db, jobQueue } from "@/server/testing/database.ts";
import { createOrder } from "@/server/testing/factories.ts";

const findInvitationJobs = async (orderId: number) =>
  (
    await db.execute<{ id: string }>(sql`
      SELECT id FROM pgboss.job
      WHERE name = 'sendOrderReviewInvitationEmail'
        AND data @> ${JSON.stringify({ orderId })}::jsonb
    `)
  ).rows;

const findStatus = async (orderId: number) =>
  (
    await db
      .select({ status: orderTable.status })
      .from(orderTable)
      .where(eq(orderTable.id, orderId))
  )[0]?.status;

const setInvitationDelay = async (reviewInvitationDelaySeconds: number | null) => {
  await getSettings(db);
  await db.update(storeSettingsTable).set({ reviewInvitationDelaySeconds });
};

describe("shipOrder", () => {
  it("ships a paid order without a review invitation by default", async () => {
    await setInvitationDelay(null);
    const order = await createOrder({}, "PAID");

    await shipOrder({ orderId: order.id }, { db, jobQueue });

    expect(await findStatus(order.id)).toBe("SHIPPED");
    expect(await findInvitationJobs(order.id)).toHaveLength(0);
  });

  it("enqueues the review invitation when it is switched on", async () => {
    await setInvitationDelay(0);
    const order = await createOrder({}, "PAID");

    await shipOrder({ orderId: order.id }, { db, jobQueue });

    expect(await findStatus(order.id)).toBe("SHIPPED");
    expect(await findInvitationJobs(order.id)).toHaveLength(1);
  });

  it("leaves orders that are not paid alone", async () => {
    const pending = await createOrder({}, "PENDING");
    const shipped = await createOrder({}, "SHIPPED");

    await shipOrder({ orderId: pending.id }, { db, jobQueue });
    await shipOrder({ orderId: shipped.id }, { db, jobQueue });

    expect(await findStatus(pending.id)).toBe("PENDING");
    expect(await findInvitationJobs(pending.id)).toHaveLength(0);
    expect(await findInvitationJobs(shipped.id)).toHaveLength(0);
  });
});
