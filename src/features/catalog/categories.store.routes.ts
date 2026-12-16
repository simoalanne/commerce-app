import { count, eq } from "drizzle-orm";

import { activeStorefrontProductAndVendor } from "@/features/catalog/storefront-visibility.ts";
import { storeRoute } from "@/server/base.ts";
import { categoryTable, imageTable, productTable, vendorTable } from "@/server/db/schema.ts";
import { resolveLocalizedFields } from "@/server/localized-fields.ts";

export const categoriesRoutes = {
  // Categories with at least one product on the storefront.
  getAll: storeRoute
    .get("/categories")
    .meta({ access: "PUBLIC", tool: true })
    .openAPI({ summary: "List the store's product categories with their IDs and product counts" })
    .handler(async ({ context }) => {
      const categories = await context.db
        .select({
          id: categoryTable.id,
          name: categoryTable.name,
          slug: categoryTable.slug,
          imageStorageKey: imageTable.storageKey,
          productCount: count(),
        })
        .from(categoryTable)
        .innerJoin(imageTable, eq(imageTable.id, categoryTable.imageId))
        .innerJoin(productTable, eq(productTable.categoryId, categoryTable.id))
        .innerJoin(vendorTable, eq(vendorTable.id, productTable.vendorId))
        .where(activeStorefrontProductAndVendor())
        .groupBy(categoryTable.id, imageTable.storageKey)
        .orderBy(categoryTable.id);

      return resolveLocalizedFields(
        categories.map(({ imageStorageKey, ...category }) => ({
          ...category,
          imageUrl: context.storage.getPublicUrl(imageStorageKey),
        })),
        context.locale,
      );
    }),
};
