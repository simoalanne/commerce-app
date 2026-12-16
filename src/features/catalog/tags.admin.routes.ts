import { RouteError } from "@better-rest/server";
import { eq } from "drizzle-orm";
import * as z from "zod";

import { adminRoute, adminTxRoute } from "@/server/base.ts";
import { productTagTable, tagTable } from "@/server/db/schema.ts";
import { EntityInUse } from "@/server/errors.ts";
import { resolveLocalizedFields } from "@/server/localized-fields.ts";
import { mergeLocalizedString, toLocalizedString } from "@/server/localized-object.ts";

const idParams = z.object({ id: z.coerce.number<number>().int().positive() });

const HexColorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Must be a hex color like #22c55e");

const TagFormSchema = z.object({
  name: z.string().min(1),
  color: HexColorSchema,
  // Derived, read-only: how many products use the tag. Populated on reads
  // (getAll), ignored on create/update.
  productCount: z.number().int().optional(),
});

export const tagsRoutes = {
  getAll: adminRoute.get("/tags").handler(async ({ context }) => {
    const tags = await context.db.query.tag.findMany({
      columns: {
        id: true,
        name: true,
        color: true,
      },
      extras: {
        productCount: (tag) =>
          context.db.$count(productTagTable, eq(productTagTable.tagId, tag.id)),
      },
      orderBy: { id: "asc" },
    });

    return resolveLocalizedFields(tags, context.locale);
  }),

  getById: adminRoute
    .get("/tags/:id")
    .params(idParams)
    .handler(async ({ params, context }) => {
      const tag = await context.db.query.tag.findFirst({
        where: { id: params.id },
        columns: { id: true, name: true, color: true },
      });
      if (!tag) throw new RouteError("NOT_FOUND", { status: 404 });
      return resolveLocalizedFields(tag, context.locale);
    }),

  create: adminTxRoute
    .post("/tags")
    .body(TagFormSchema)
    .handler(async ({ body, context }) => {
      const [tag] = await context.db
        .insert(tagTable)
        .values({
          name: toLocalizedString(body.name, context.locale),
          color: body.color,
        })
        .returning();

      return { id: tag.id };
    }),

  update: adminTxRoute
    .put("/tags/:id")
    .params(idParams)
    .body(TagFormSchema)
    .handler(async ({ params, body, context }) => {
      const existingTag = await context.db.query.tag.findFirst({
        where: { id: params.id },
      });
      if (!existingTag) throw new RouteError("NOT_FOUND", { status: 404 });

      await context.db
        .update(tagTable)
        .set({
          name: mergeLocalizedString(existingTag.name, body.name, context.locale),
          color: body.color,
        })
        .where(eq(tagTable.id, params.id));
    }),

  delete: adminTxRoute
    .delete("/tags/:id")
    .params(idParams)
    .error(EntityInUse)
    .handler(async ({ params, context }) => {
      // Tags are a shared library: deleting one removes it from every product
      // that uses it (the admin page confirms first). Unlink before deleting so
      // the ProductTag restrict constraint is satisfied.
      await context.db.delete(productTagTable).where(eq(productTagTable.tagId, params.id));
      const deleted = (
        await context.db.delete(tagTable).where(eq(tagTable.id, params.id)).returning()
      )[0];
      if (!deleted) throw new RouteError("NOT_FOUND", { status: 404 });
    }),

  getOptionsForForm: adminRoute.get("/tags/options-for-form").handler(async ({ context }) => {
    const result = await context.db.query.tag.findMany({
      columns: { id: true, name: true },
    });
    return resolveLocalizedFields(
      result.map(({ id, name }) => ({ id, name })),
      context.locale,
    );
  }),
};
