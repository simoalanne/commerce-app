import { eq, sql } from "drizzle-orm";
import * as z from "zod";

import {
  buildSummaryResponse,
  getSummaryWindowBounds,
  type OrderQueryRow,
} from "@/features/summary/summary-utils.ts";
import { adminRoute } from "@/server/base.ts";
import type { Db } from "@/server/db/client.ts";
import {
  customerAccountTable,
  orderTable,
  type OrderStatus,
  productTable,
} from "@/server/db/schema.ts";

const PAID_REVENUE_STATUSES: OrderStatus[] = ["PAID", "SHIPPED"];
const paidRevenueStatuses = sql.join(
  PAID_REVENUE_STATUSES.map((status) => sql`${status}`),
  sql`, `,
);

const queryOrderSummaryRows = async (
  db: Db,
  {
    now,
    currentStart,
    previousStart,
  }: {
    now: Date;
    currentStart: Date;
    previousStart: Date;
  },
) =>
  (
    await db.execute<OrderQueryRow>(sql`
		WITH filtered AS (
			SELECT created_at, charged_total_cents, status
			FROM ${orderTable}
			WHERE created_at >= ${previousStart} AND created_at < ${now}
		),
		range_series AS (
			SELECT gs::date AS day
			FROM generate_series(${currentStart}::date, ${now}::date, interval '1 day') gs
		),
		daily AS (
			SELECT
				rs.day,
				COALESCE(SUM(
					CASE
						WHEN f.status IN (${paidRevenueStatuses})
						THEN f.charged_total_cents
						ELSE 0
					END
				), 0)::numeric AS revenue,
				COUNT(f.created_at)::bigint AS orders
			FROM range_series rs
			LEFT JOIN filtered f
				ON f.created_at >= rs.day
				AND f.created_at < rs.day + interval '1 day'
				AND f.created_at >= ${currentStart}
			GROUP BY rs.day
			ORDER BY rs.day
		)
		SELECT
			COALESCE(SUM(
				CASE
					WHEN f.created_at >= ${currentStart}
						AND f.created_at < ${now}
						AND f.status IN (${paidRevenueStatuses})
					THEN f.charged_total_cents
					ELSE 0
				END
			), 0)::numeric AS current_revenue,
			COALESCE(SUM(
				CASE
					WHEN f.created_at >= ${previousStart}
						AND f.created_at < ${currentStart}
						AND f.status IN (${paidRevenueStatuses})
					THEN f.charged_total_cents
					ELSE 0
				END
			), 0)::numeric AS previous_revenue,
			COUNT(*) FILTER (
				WHERE f.created_at >= ${currentStart}
					AND f.created_at < ${now}
					AND f.status IN (${paidRevenueStatuses})
			)::int AS current_paid_orders,
			COUNT(*) FILTER (
				WHERE f.created_at >= ${previousStart}
					AND f.created_at < ${currentStart}
					AND f.status IN (${paidRevenueStatuses})
			)::int AS previous_paid_orders,
			(
				SELECT json_agg(
					json_build_object(
						'date', to_char(day, 'YYYY-MM-DD'),
						'revenueCents', revenue,
						'orders', orders
					)
					ORDER BY day
				)
				FROM daily
			) AS chart
		FROM filtered f
	`)
  ).rows;

const queryActiveProductCountRows = async (db: Db) =>
  await db.$count(productTable, eq(productTable.storefrontVisibility, "ACTIVE"));

const queryCustomerCountRows = async (db: Db) => await db.$count(customerAccountTable);

export const summaryRoutes = {
  get: adminRoute
    .get("/summary")
    .query(
      z.object({
        days: z.coerce.number<number>().int().min(7).max(90).optional(),
      }),
    )
    .handler(async ({ query, context }) => {
      const { days = 90 } = query;
      const now = new Date();
      const { currentStart, previousStart } = getSummaryWindowBounds(now, days);

      const [orderRows, activeProducts, customers] = await Promise.all([
        queryOrderSummaryRows(context.db, {
          now,
          currentStart,
          previousStart,
        }),
        queryActiveProductCountRows(context.db),
        queryCustomerCountRows(context.db),
      ]);

      return buildSummaryResponse({
        now,
        days,
        orderRow: orderRows[0],
        activeProducts,
        customers,
      });
    }),
};
