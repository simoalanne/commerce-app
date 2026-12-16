import { RouteError } from "@better-rest/server";
import { eq } from "drizzle-orm";
import * as z from "zod";

import { PromotionCodeFormSchema } from "@/features/promotions/promotion-code-form.ts";
import { adminRoute, adminTxRoute } from "@/server/base.ts";
import { promotionCodeTable } from "@/server/db/schema.ts";
import tryDeleteEntity from "@/server/db/try-delete-entity.ts";
import { EntityInUse } from "@/server/errors.ts";

const idParams = z.object({ id: z.coerce.number<number>().int().positive() });

export const promotionCodesRoutes = {
  getAll: adminRoute.get("/promotion-codes").handler(
    async ({ context }) =>
      await context.db.query.promotionCode.findMany({
        orderBy: { createdAt: "desc", id: "desc" },
      }),
  ),

  getById: adminRoute
    .get("/promotion-codes/:id")
    .params(idParams)
    .handler(async ({ params, context }) => {
      const promotionCode = await context.db.query.promotionCode.findFirst({
        where: {
          id: params.id,
        },
      });
      if (!promotionCode) throw new RouteError("NOT_FOUND", { status: 404 });
      return promotionCode;
    }),

  create: adminTxRoute
    .post("/promotion-codes")
    .body(PromotionCodeFormSchema)
    .handler(async ({ body, context }) => {
      const [promotionCode] = await context.db.insert(promotionCodeTable).values(body).returning();

      return { id: promotionCode.id };
    }),

  update: adminTxRoute
    .put("/promotion-codes/:id")
    .params(idParams)
    .body(PromotionCodeFormSchema)
    .handler(async ({ params, body, context }) => {
      const [updated] = await context.db
        .update(promotionCodeTable)
        .set(body)
        .where(eq(promotionCodeTable.id, params.id))
        .returning({ id: promotionCodeTable.id });
      if (!updated) throw new RouteError("NOT_FOUND", { status: 404 });
    }),

  delete: adminTxRoute
    .delete("/promotion-codes/:id")
    .params(idParams)
    .error(EntityInUse)
    .handler(async ({ params, context }) => {
      const [deleted] = await tryDeleteEntity(() =>
        context.db
          .delete(promotionCodeTable)
          .where(eq(promotionCodeTable.id, params.id))
          .returning(),
      );
      if (!deleted) throw new RouteError("NOT_FOUND", { status: 404 });
    }),

  getOptionsForForm: adminRoute
    .get("/promotion-codes/options-for-form")
    .handler(async ({ context }) => {
      const promotionCodes = await context.db.query.promotionCode.findMany({
        columns: {
          id: true,
          code: true,
        },
        orderBy: { code: "asc", id: "asc" },
      });

      return promotionCodes.map(({ id, code }) => ({
        id,
        name: code,
      }));
    }),
};
