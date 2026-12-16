import { RouteError } from "@better-rest/server";
import { eq } from "drizzle-orm";
import * as z from "zod";

import { CategoryFormSchema } from "@/features/catalog/category-form.ts";
import { getSettings } from "@/features/settings/settings.ts";
import { adminRoute, adminTxRoute } from "@/server/base.ts";
import { categoryTable } from "@/server/db/schema.ts";
import tryDeleteEntity from "@/server/db/try-delete-entity.ts";
import { EntityInUse } from "@/server/errors.ts";
import { resolveLocalizedFields } from "@/server/localized-fields.ts";
import {
  mergeLocalizedSlug,
  mergeLocalizedString,
  toLocalizedSlug,
  toLocalizedString,
} from "@/server/localized-object.ts";

const idParams = z.object({ id: z.coerce.number<number>().int().positive() });

const categoryColumns = {
  id: true,
  name: true,
  slug: true,
  markupPercent: true,
  imageId: true,
} as const;

export const categoriesRoutes = {
  getProductMarkupDefaults: adminRoute
    .get("/categories/product-markup-defaults")
    .handler(async ({ context }) => {
      const categories = await context.db.query.category.findMany({
        columns: { id: true, markupPercent: true },
      });

      return {
        defaultMarkupPercent: (await getSettings(context.db)).defaultMarkupPercent,
        categories: categories.map((category) => ({
          id: category.id,
          markupPercent: category.markupPercent,
        })),
      };
    }),

  getAll: adminRoute
    .get("/categories")
    .handler(async ({ context }) =>
      resolveLocalizedFields(
        await context.db.query.category.findMany({ columns: categoryColumns }),
        context.locale,
      ),
    ),

  getById: adminRoute
    .get("/categories/:id")
    .params(idParams)
    .handler(async ({ params, context }) => {
      const category = await context.db.query.category.findFirst({
        where: { id: params.id },
        columns: categoryColumns,
      });
      if (!category) throw new RouteError("NOT_FOUND", { status: 404 });
      return resolveLocalizedFields(category, context.locale);
    }),

  create: adminTxRoute
    .post("/categories")
    .body(CategoryFormSchema)
    .handler(async ({ body, context }) => {
      const [{ id }] = await context.db
        .insert(categoryTable)
        .values({
          name: toLocalizedString(body.name, context.locale),
          slug: toLocalizedSlug(body.name, context.locale),
          markupPercent: body.markupPercent,
          imageId: body.imageId,
        })
        .returning({ id: categoryTable.id });

      return { id };
    }),

  update: adminTxRoute
    .put("/categories/:id")
    .params(idParams)
    .body(CategoryFormSchema)
    .handler(async ({ params, body, context }) => {
      const existingCategory = await context.db.query.category.findFirst({
        where: { id: params.id },
        columns: { name: true, slug: true },
      });
      if (!existingCategory) throw new RouteError("NOT_FOUND", { status: 404 });
      const affectedProducts = await context.db.query.product.findMany({
        where: { categoryId: params.id },
        columns: { id: true },
      });
      const affectedProductIds = affectedProducts.map((product) => product.id);

      await context.db
        .update(categoryTable)
        .set({
          name: mergeLocalizedString(existingCategory.name, body.name, context.locale),
          slug: mergeLocalizedSlug(existingCategory.slug, body.name, context.locale),
          markupPercent: body.markupPercent,
          imageId: body.imageId,
        })
        .where(eq(categoryTable.id, params.id));
      await context.enqueueJob({
        type: "invalidateSearchIndex",
        payload: { productIds: affectedProductIds },
      });
    }),

  delete: adminTxRoute
    .delete("/categories/:id")
    .params(idParams)
    .error(EntityInUse)
    .handler(async ({ params, context }) => {
      const products = await context.db.query.product.findMany({
        where: { categoryId: params.id },
        columns: { id: true },
      });
      const productIds = products.map((product) => product.id);

      await tryDeleteEntity(() =>
        context.db.delete(categoryTable).where(eq(categoryTable.id, params.id)),
      );
      await context.enqueueJob({
        type: "invalidateSearchIndex",
        payload: { productIds },
      });
    }),

  getOptionsForForm: adminRoute.get("/categories/options-for-form").handler(async ({ context }) =>
    resolveLocalizedFields(
      await context.db.query.category.findMany({
        columns: { id: true, name: true },
      }),
      context.locale,
    ),
  ),
};
