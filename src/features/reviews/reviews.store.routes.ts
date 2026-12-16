import { and, avg, count, eq } from "drizzle-orm";
import * as z from "zod";

import { getReviewSummaryMap, getReviewerDisplayName } from "@/features/reviews/review-summary.ts";
import { storeRoute } from "@/server/base.ts";
import { reviewTable } from "@/server/db/schema.ts";
import { resolveLocalizedFields } from "@/server/localized-fields.ts";

export const reviewsRoutes = {
  list: storeRoute
    .get("/reviews")
    .meta({ access: "PUBLIC" })
    .handler(async ({ context }) => {
      const LANDING_REVIEWS_LIMIT = 40;
      const LANDING_REVIEWS_FETCH_WINDOW = 200;

      const where = {
        status: "APPROVED" as const,
        kind: "PRODUCT" as const,
      };

      const [[summaryAggregate], reviews] = await Promise.all([
        context.db
          .select({ avgRating: avg(reviewTable.rating), reviewCount: count() })
          .from(reviewTable)
          .where(and(eq(reviewTable.status, where.status), eq(reviewTable.kind, where.kind))),
        context.db.query.review.findMany({
          where,
          orderBy: { createdAt: "desc", id: "desc" },
          limit: LANDING_REVIEWS_FETCH_WINDOW,
          with: {
            images: {
              columns: {
                storageKey: true,
              },
            },
            product: {
              columns: {
                name: true,
                slug: true,
                storefrontVisibility: true,
              },
              with: {
                images: {
                  limit: 1,
                  columns: {},
                  with: { image: { columns: { storageKey: true } } },
                },
              },
            },
          },
        }),
      ]);

      const seenCustomerIds = new Set<number>();
      const publicReviews = reviews
        .filter((review) => {
          if (review.customerId == null) {
            return true;
          }
          if (seenCustomerIds.has(review.customerId)) {
            return false;
          }
          seenCustomerIds.add(review.customerId);
          return true;
        })
        .slice(0, LANDING_REVIEWS_LIMIT)
        .map((review) => {
          if (!review.product) {
            throw new Error(`Expected product relation for product review ${review.id}`);
          }

          return {
            kind: "PRODUCT" as const,
            id: review.id,
            rating: review.rating,
            comment: review.comment ?? null,
            imageUrl: review.images?.[0]?.storageKey
              ? context.storage.getPublicUrl(review.images[0].storageKey)
              : null,
            customerName: getReviewerDisplayName(review.reviewerName, review.showReviewerName),
            productName: review.product.name,
            productSlug: review.product.slug,
            isProductActive: review.product.storefrontVisibility === "ACTIVE",
            productImageUrl: review.product.images[0]?.image.storageKey
              ? context.storage.getPublicUrl(review.product.images[0].image.storageKey)
              : null,
            createdAt: review.createdAt,
          };
        });

      return resolveLocalizedFields(
        {
          summary: {
            avgRating:
              summaryAggregate.avgRating != null
                ? Number(Number(summaryAggregate.avgRating).toFixed(1))
                : 0,
            reviewCount: summaryAggregate.reviewCount,
          },
          reviews: publicReviews,
        },
        context.locale,
      );
    }),

  getByProduct: storeRoute
    .get("/reviews/products/:productId")
    .meta({ access: "PUBLIC" })
    .params(
      z.object({
        productId: z.coerce.number<number>().int().positive(),
      }),
    )
    .handler(async ({ params, context }) => {
      const [summaries, reviews] = await Promise.all([
        getReviewSummaryMap(context.db, "PRODUCT", [params.productId]),
        context.db.query.review.findMany({
          where: {
            kind: "PRODUCT",
            status: "APPROVED",
            productId: params.productId,
          },
          orderBy: { createdAt: "desc", id: "desc" },
        }),
      ]);
      const summary = summaries.get(params.productId) ?? { avgRating: 0, reviewCount: 0 };

      return {
        summary,
        items: reviews.map((review) => ({
          id: review.id,
          productId: review.productId ?? params.productId,
          rating: review.rating,
          comment: review.comment ?? null,
          createdAt: review.createdAt,
          updatedAt: review.updatedAt,
          reviewer: {
            isAnonymous: !review.showReviewerName,
            displayName: getReviewerDisplayName(review.reviewerName, review.showReviewerName),
          },
        })),
      };
    }),
};
