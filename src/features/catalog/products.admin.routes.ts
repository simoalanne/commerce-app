import { RouteError } from "@better-rest/server";
import { eq } from "drizzle-orm";
import * as z from "zod";

import { ProductFormSchema } from "@/features/catalog/product-form.ts";
import { adminRoute, adminTxRoute } from "@/server/base.ts";
import type { Db } from "@/server/db/client.ts";
import { productImageTable, productTable, productTagTable } from "@/server/db/schema.ts";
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

const productLinksWith = {
  images: { columns: { imageId: true }, orderBy: { imageId: "asc" } },
  tags: { columns: { tagId: true }, orderBy: { tagId: "asc" } },
} as const;

const replaceProductLinks = async (
  db: Db,
  productId: number,
  { images, tags }: { images: number[]; tags: number[] },
) => {
  await db.delete(productImageTable).where(eq(productImageTable.productId, productId));
  await db.delete(productTagTable).where(eq(productTagTable.productId, productId));
  if (images.length > 0) {
    await db.insert(productImageTable).values(images.map((imageId) => ({ productId, imageId })));
  }
  if (tags.length > 0) {
    await db.insert(productTagTable).values(tags.map((tagId) => ({ productId, tagId })));
  }
};

export const productsRoutes = {
  getAll: adminRoute.get("/products").handler(async ({ context }) => {
    const products = await context.db.query.product.findMany({ with: productLinksWith });

    return resolveLocalizedFields(products, context.locale);
  }),

  getById: adminRoute
    .get("/products/:id")
    .params(idParams)
    .handler(async ({ params, context }) => {
      const product = await context.db.query.product.findFirst({
        where: { id: params.id },
        with: productLinksWith,
      });
      if (!product) throw new RouteError("NOT_FOUND", { status: 404 });

      return resolveLocalizedFields(product, context.locale);
    }),

  create: adminTxRoute
    .post("/products")
    .body(ProductFormSchema)
    .handler(async ({ body, context }) => {
      const { categoryId, vendorId, images, tags, ...data } = body;

      const [{ id }] = await context.db
        .insert(productTable)
        .values({
          ...data,
          name: toLocalizedString(data.name, context.locale),
          slug: toLocalizedSlug(data.name, context.locale),
          headline: toLocalizedString(data.headline, context.locale),
          fullDescription: toLocalizedString(data.fullDescription, context.locale),
          categoryId,
          vendorId,
        })
        .returning({ id: productTable.id });
      await replaceProductLinks(context.db, id, { images, tags });
      await context.enqueueJob({
        type: "invalidateSearchIndex",
        payload: { productIds: [id] },
      });

      return { id };
    }),

  update: adminTxRoute
    .put("/products/:id")
    .params(idParams)
    .body(ProductFormSchema)
    .handler(async ({ params, body, context }) => {
      const { id } = params;
      const { categoryId, images, tags, ...data } = body;
      const existingProduct = await context.db.query.product.findFirst({
        where: { id },
        columns: { name: true, slug: true, headline: true, fullDescription: true },
      });
      if (!existingProduct) throw new RouteError("NOT_FOUND", { status: 404 });

      await context.db
        .update(productTable)
        .set({
          name: mergeLocalizedString(existingProduct.name, data.name, context.locale),
          slug: mergeLocalizedSlug(existingProduct.slug, data.name, context.locale),
          headline: mergeLocalizedString(existingProduct.headline, data.headline, context.locale),
          fullDescription: mergeLocalizedString(
            existingProduct.fullDescription,
            data.fullDescription,
            context.locale,
          ),
          costPriceCents: data.costPriceCents,
          salesPriceCents: data.salesPriceCents,
          currentStock: data.currentStock,
          storefrontVisibility: data.storefrontVisibility,
          isFeatured: data.isFeatured,
          categoryId: categoryId ?? null,
          purchaseLimitPerOrder: data.purchaseLimitPerOrder,
        })
        .where(eq(productTable.id, id));
      await replaceProductLinks(context.db, id, { images, tags });
      await context.enqueueJob({
        type: "invalidateSearchIndex",
        payload: { productIds: [id] },
      });
    }),

  delete: adminTxRoute
    .delete("/products/:id")
    .params(idParams)
    .error(EntityInUse)
    .handler(async ({ params, context }) => {
      const { id } = params;

      await tryDeleteEntity(() => context.db.delete(productTable).where(eq(productTable.id, id)));
      await context.enqueueJob({
        type: "invalidateSearchIndex",
        payload: { productIds: [id] },
      });
    }),

  getOptionsForForm: adminRoute.get("/products/options-for-form").handler(async ({ context }) => {
    const result = await context.db.query.product.findMany({
      columns: { id: true, name: true, sku: true },
    });

    return resolveLocalizedFields(
      result.map(({ id, name }) => ({ id, name })),
      context.locale,
    );
  }),
};
