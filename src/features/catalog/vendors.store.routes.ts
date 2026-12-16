import { RouteError } from "@better-rest/server";
import * as z from "zod";

import { FIRST_LINKED_IMAGE_SELECT, getFirstLinkedImageUrl } from "@/features/catalog/image-url.ts";
import { activeStorefrontVendorWhere } from "@/features/catalog/storefront-visibility.ts";
import { getReviewSummaryMap } from "@/features/reviews/review-summary.ts";
import { storeRoute } from "@/server/base.ts";
import { resolveLocalizedFields } from "@/server/localized-fields.ts";

export const vendorsRoutes = {
  getBySlug: storeRoute
    .get("/vendors/by-slug/:slug")
    .meta({ access: "PUBLIC" })
    .params(z.object({ slug: z.string().min(1).max(255) }))
    .handler(async ({ params, context }) => {
      const vendor = await context.db.query.vendor.findFirst({
        where: { ...activeStorefrontVendorWhere(), slug: params.slug },
        with: {
          images: FIRST_LINKED_IMAGE_SELECT,
        },
      });

      if (!vendor) {
        throw new RouteError("NOT_FOUND", { status: 404 });
      }
      const ratings = await getReviewSummaryMap(context.db, "VENDOR", [vendor.id]);

      return resolveLocalizedFields(
        {
          id: vendor.id,
          slug: vendor.slug,
          name: vendor.name,
          isFeatured: vendor.isFeatured,
          imageUrl: getFirstLinkedImageUrl(context.storage, vendor.images),
          tags: vendor.tags,
          avgRating: ratings.get(vendor.id)?.avgRating ?? null,
          totalRatings: ratings.get(vendor.id)?.reviewCount ?? null,
          story: vendor.story,
          slogan: vendor.slogan,
        },
        context.locale,
      );
    }),

  getAll: storeRoute
    .get("/vendors")
    .meta({ access: "PUBLIC" })
    .handler(async ({ context }) => {
      const vendors = await context.db.query.vendor.findMany({
        where: activeStorefrontVendorWhere(),
        with: {
          images: FIRST_LINKED_IMAGE_SELECT,
        },
        orderBy: {
          id: "asc",
        },
      });
      const ratings = await getReviewSummaryMap(
        context.db,
        "VENDOR",
        vendors.map((vendor) => vendor.id),
      );

      return resolveLocalizedFields(
        vendors.map((vendor) => ({
          id: vendor.id,
          slug: vendor.slug,
          name: vendor.name,
          slogan: vendor.slogan,
          isFeatured: vendor.isFeatured,
          imageUrl: getFirstLinkedImageUrl(context.storage, vendor.images),
          tags: vendor.tags,
          avgRating: ratings.get(vendor.id)?.avgRating ?? null,
          totalRatings: ratings.get(vendor.id)?.reviewCount ?? null,
        })),
        context.locale,
      );
    }),

  getReviews: storeRoute
    .get("/vendors/:id/reviews")
    .meta({ access: "PUBLIC" })
    .params(
      z.object({
        id: z.coerce.number<number>().int().positive(),
      }),
    )
    .query(
      z.object({
        limit: z.coerce.number<number>().int().min(1).max(20).optional(),
      }),
    )
    .handler(async ({ params, query, context }) => {
      const { id } = params;
      const { limit = 10 } = query;

      const vendor = await context.db.query.vendor.findFirst({
        where: activeStorefrontVendorWhere({ vendorId: id }),
        columns: { id: true },
      });
      if (!vendor) throw new RouteError("NOT_FOUND", { status: 404 });

      const reviews = await context.db.query.review.findMany({
        where: {
          kind: "VENDOR",
          status: "APPROVED",
          vendorId: id,
        },
        orderBy: {
          updatedAt: "desc",
        },
        limit,
      });

      return reviews.map((review) => {
        const displayName = review.showReviewerName ? review.reviewerName.trim() : "Anonymous";

        return {
          id: review.id,
          vendorId: id,
          rating: review.rating,
          comment: review.comment,
          createdAt: review.createdAt,
          updatedAt: review.updatedAt,
          reviewer: {
            isAnonymous: !review.showReviewerName,
            displayName,
          },
        };
      });
    }),
};
