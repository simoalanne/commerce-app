import { and, count, eq, notInArray, sql, sum } from "drizzle-orm";
import * as z from "zod";

import { adminRoute } from "@/server/base.ts";
import { customerAccountTable, orderTable, userTable } from "@/server/db/schema.ts";

export const customersRoutes = {
  getAll: adminRoute
    .get("/customers")
    .query(
      z.object({
        customerId: z.coerce.number<number>().int().positive().optional(),
      }),
    )
    .handler(async ({ query, context }) => {
      const customers = await context.db
        .select({
          id: customerAccountTable.id,
          email: userTable.email,
          fullName: userTable.name,
          orderCount: count(orderTable.id),
          lifetimeValueCents:
            sql<number>`coalesce(${sum(orderTable.chargedTotalCents)}, 0)`.mapWith(Number),
          latestOrderCity: sql<
            string | null
          >`(array_agg(${orderTable.orderDetails}->'shippingAddress'->>'city' ORDER BY ${orderTable.createdAt} DESC))[1]`,
        })
        .from(customerAccountTable)
        .innerJoin(userTable, eq(userTable.id, customerAccountTable.userId))
        .leftJoin(
          orderTable,
          and(
            eq(orderTable.customerId, customerAccountTable.id),
            notInArray(orderTable.status, ["PENDING", "EXPIRED"]),
          ),
        )
        .where(query.customerId ? eq(customerAccountTable.id, query.customerId) : undefined)
        .groupBy(customerAccountTable.id, userTable.id);

      return customers;
    }),
};
