import { RouteError } from "@better-rest/server";
import { eq } from "drizzle-orm";
import * as z from "zod";

import { VendorFormSchema } from "@/features/catalog/vendor-form.ts";
import { slugify } from "@/lib/slugify.ts";
import { adminRoute, adminTxRoute } from "@/server/base.ts";
import type { Db } from "@/server/db/client.ts";
import { productTable, vendorImageTable, vendorTable } from "@/server/db/schema.ts";
import tryDeleteEntity from "@/server/db/try-delete-entity.ts";
import { EntityInUse } from "@/server/errors.ts";
import { resolveLocalizedFields } from "@/server/localized-fields.ts";
import { mergeLocalizedString, toLocalizedString } from "@/server/localized-object.ts";

const idParams = z.object({ id: z.coerce.number<number>().int().positive() });

const findVendorProductIds = async (db: Db, vendorId: number) =>
  (
    await db
      .select({ id: productTable.id })
      .from(productTable)
      .where(eq(productTable.vendorId, vendorId))
  ).map((product) => product.id);

const replaceVendorImages = async (db: Db, vendorId: number, imageIds: number[]) => {
  await db.delete(vendorImageTable).where(eq(vendorImageTable.vendorId, vendorId));
  if (imageIds.length > 0) {
    await db.insert(vendorImageTable).values(imageIds.map((imageId) => ({ vendorId, imageId })));
  }
};

export const vendorsRoutes = {
  getAll: adminRoute.get("/vendors").handler(async ({ context }) => {
    const vendors = await context.db.query.vendor.findMany();

    return resolveLocalizedFields(vendors, context.locale);
  }),

  getById: adminRoute
    .get("/vendors/:id")
    .params(idParams)
    .handler(async ({ params, context }) => {
      const vendor = await context.db.query.vendor.findFirst({
        where: { id: params.id },
        with: { images: { columns: { imageId: true }, orderBy: { imageId: "asc" } } },
      });
      if (!vendor) throw new RouteError("NOT_FOUND", { status: 404 });

      return resolveLocalizedFields(vendor, context.locale);
    }),

  create: adminTxRoute
    .post("/vendors")
    .body(VendorFormSchema)
    .handler(async ({ body, context }) => {
      const { images, ...data } = body;

      const [{ id }] = await context.db
        .insert(vendorTable)
        .values({
          ...data,
          slug: slugify(data.name),
          slogan: toLocalizedString(data.slogan, context.locale),
          story: toLocalizedString(data.story, context.locale),
          tags: toLocalizedString(data.tags, context.locale),
        })
        .returning({ id: vendorTable.id });
      await replaceVendorImages(context.db, id, images);

      return { id };
    }),

  update: adminTxRoute
    .put("/vendors/:id")
    .params(idParams)
    .body(VendorFormSchema)
    .handler(async ({ params, body, context }) => {
      const { id } = params;
      const { images, ...data } = body;
      const existingVendor = await context.db.query.vendor.findFirst({
        where: { id },
        columns: { slogan: true, story: true, tags: true },
      });
      if (!existingVendor) throw new RouteError("NOT_FOUND", { status: 404 });
      const affectedProductIds = await findVendorProductIds(context.db, id);

      await context.db
        .update(vendorTable)
        .set({
          slug: slugify(data.name),
          name: data.name,
          storefrontVisibility: data.storefrontVisibility,
          isFeatured: data.isFeatured,
          slogan: mergeLocalizedString(existingVendor.slogan, data.slogan, context.locale),
          story: mergeLocalizedString(existingVendor.story, data.story, context.locale),
          tags: mergeLocalizedString(existingVendor.tags, data.tags, context.locale),
        })
        .where(eq(vendorTable.id, id));
      await replaceVendorImages(context.db, id, images);
      await context.enqueueJob({
        type: "invalidateSearchIndex",
        payload: {
          productIds: affectedProductIds,
        },
      });
    }),

  delete: adminTxRoute
    .delete("/vendors/:id")
    .params(idParams)
    .error(EntityInUse)
    .handler(async ({ params, context }) => {
      const { id } = params;
      const productIds = await findVendorProductIds(context.db, id);

      await tryDeleteEntity(() => context.db.delete(vendorTable).where(eq(vendorTable.id, id)));
      await context.enqueueJob({
        type: "invalidateSearchIndex",
        payload: {
          productIds,
        },
      });
    }),

  getOptionsForForm: adminRoute.get("/vendors/options-for-form").handler(async ({ context }) => {
    const result = await context.db.query.vendor.findMany({
      columns: { id: true, name: true },
    });

    return result.map(({ id, name }) => ({ id, name }));
  }),
};
