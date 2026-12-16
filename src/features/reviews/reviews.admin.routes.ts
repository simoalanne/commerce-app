import { RouteError } from "@better-rest/server";
import { eq } from "drizzle-orm";
import * as z from "zod";

import { adminRoute, adminTxRoute } from "@/server/base.ts";
import { reviewTable } from "@/server/db/schema.ts";
import { resolveLocalizedFields } from "@/server/localized-fields.ts";

const reviewStatusSchema = z.enum(["PENDING", "APPROVED", "REJECTED"]);

const storeExperienceLabel = "Store experience";

export const reviewsRoutes = {
  getAll: adminRoute
    .get("/reviews")
    .query(
      z.object({
        status: reviewStatusSchema.optional(),
      }),
    )
    .handler(async ({ query, context }) => {
      const reviews = await context.db.query.review.findMany({
        where: query.status ? { status: query.status } : {},
        orderBy: { updatedAt: "desc", id: "desc" },
        columns: {
          id: true,
          kind: true,
          status: true,
          rating: true,
          comment: true,
          orderId: true,
          createdAt: true,
          updatedAt: true,
        },
        with: {
          images: {
            columns: {
              id: true,
              storageKey: true,
            },
          },
          vendor: {
            columns: {
              name: true,
            },
          },
          product: {
            columns: {
              name: true,
            },
          },
        },
      });

      return resolveLocalizedFields(
        reviews.map((review) => {
          const baseRecord = {
            id: review.id,
            status: review.status,
            rating: review.rating,
            comment: review.comment,
            orderId: review.orderId,
            image: review.images[0]
              ? {
                  id: review.images[0].id,
                  url: context.storage.getPublicUrl(review.images[0].storageKey),
                }
              : null,
            createdAt: review.createdAt,
            updatedAt: review.updatedAt,
          };

          switch (review.kind) {
            case "VENDOR":
              if (!review.vendor) {
                throw new Error("Vendor review is missing vendor relation");
              }

              return {
                ...baseRecord,
                kind: review.kind,
                targetLabel: review.vendor.name,
              };
            case "PRODUCT":
              if (!review.product) {
                throw new Error("Product review is missing product relation");
              }

              return {
                ...baseRecord,
                kind: review.kind,
                targetLabel: review.product.name,
              };
            case "STORE_EXPERIENCE":
              return {
                ...baseRecord,
                kind: review.kind,
                targetLabel: storeExperienceLabel,
              };
            default:
              throw new Error(`Unsupported kind of review ${review.id}`);
          }
        }),
        context.locale,
      );
    }),

  updateStatus: adminTxRoute
    .put("/reviews/:id/status")
    .params(z.object({ id: z.coerce.number<number>().int().positive() }))
    .body(z.object({ status: reviewStatusSchema }))
    .handler(async ({ params, body, context }) => {
      const [review] = await context.db
        .update(reviewTable)
        .set({ status: body.status })
        .where(eq(reviewTable.id, params.id))
        .returning({
          kind: reviewTable.kind,
          productId: reviewTable.productId,
          vendorId: reviewTable.vendorId,
        });
      if (!review) throw new RouteError("NOT_FOUND", { status: 404 });
    }),
};
