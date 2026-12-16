import { RouteError } from "@better-rest/server";
import { sql } from "drizzle-orm";
import * as z from "zod";

import { getReviewSummaryMap, type ReviewSummary } from "@/features/reviews/review-summary.ts";
import { storeRoute } from "@/server/base.ts";
import type { Db } from "@/server/db/client.ts";
import type { productTable } from "@/server/db/schema.ts";
import { resolveLocalizedFields } from "@/server/localized-fields.ts";
import type { ObjectStorage } from "@/server/storage/storage.ts";

import {
  ALL_LINKED_IMAGES_SELECT,
  FIRST_LINKED_IMAGE_SELECT,
  getFirstLinkedImageUrl,
  getLinkedImageUrls,
} from "./image-url.ts";
import { ProductListSearch } from "./product-list-search.ts";
import { activeStorefrontProductWhere } from "./storefront-visibility.ts";

const productWith = {
  vendor: { columns: { name: true, slug: true } },
  category: { columns: { id: true, name: true, slug: true } },
  tags: {
    orderBy: { tagId: "asc" },
    columns: {},
    with: { tag: { columns: { name: true, color: true } } },
  },
} as const;

type ProductScope = { id?: number; slug?: string };

const findProduct = (db: Db, { id, slug }: ProductScope) =>
  db.query.product.findFirst({
    where: {
      ...activeStorefrontProductWhere({ productId: id }),
      // Slugs are localized; any locale's slug finds the product.
      ...(slug === undefined
        ? {}
        : {
            RAW: (product) =>
              sql`EXISTS (SELECT 1 FROM jsonb_each_text(${product.slug}) WHERE value = ${slug})`,
          }),
    },
    with: { ...productWith, images: ALL_LINKED_IMAGES_SELECT },
  });

type ProductWithRelations = NonNullable<Awaited<ReturnType<typeof findProduct>>>;

const toProductSummary = (
  storage: ObjectStorage,
  product: ProductWithRelations,
  reviewSummary: ReviewSummary | undefined,
) => ({
  id: product.id,
  slug: product.slug,
  sku: product.sku,
  name: product.name,
  headline: product.headline,
  category: product.category,
  vendorName: product.vendor.name,
  vendorSlug: product.vendor.slug,
  tags: product.tags.map((productTag) => productTag.tag),
  imageUrl: getFirstLinkedImageUrl(storage, product.images),
  priceCents: product.salesPriceCents,
  availableStock: Math.max(0, product.currentStock - product.reservedStock),
  purchaseLimitPerOrder: product.purchaseLimitPerOrder,
  isOutOfStock: product.currentStock - product.reservedStock <= 0,
  isFeatured: product.isFeatured,
  avgRating: reviewSummary?.avgRating ?? 0,
  reviewCount: reviewSummary?.reviewCount ?? 0,
});

const getProductDetail = async (db: Db, storage: ObjectStorage, scope: ProductScope) => {
  const product = await findProduct(db, scope);
  if (!product) throw new RouteError("NOT_FOUND", { status: 404 });
  const reviewSummaries = await getReviewSummaryMap(db, "PRODUCT", [product.id]);

  return {
    ...toProductSummary(storage, product, reviewSummaries.get(product.id)),
    fullDescription: product.fullDescription,
    imageUrls: getLinkedImageUrls(storage, product.images),
  };
};

const sortOrders = {
  newest: { createdAt: "desc", id: "desc" },
  "price-asc": { salesPriceCents: "asc", id: "asc" },
  "price-desc": { salesPriceCents: "desc", id: "asc" },
  // Ratings are averages of reviews, so they are sorted after reading. Equal ones stay newest first.
  rating: { createdAt: "desc", id: "desc" },
} as const;

const PAGE_SIZE = 12;

const productListWhere = (
  {
    categories,
    vendors,
    minPriceCents,
    maxPriceCents,
    inStock,
    featured,
  }: z.output<typeof ProductListSearch>,
  productIds: number[] | undefined,
) => ({
  ...activeStorefrontProductWhere({ productIds }),
  ...(categories ? { categoryId: { in: categories } } : {}),
  ...(vendors ? { vendorId: { in: vendors } } : {}),
  ...(minPriceCents === undefined && maxPriceCents === undefined
    ? {}
    : { salesPriceCents: { gte: minPriceCents ?? 0, lte: maxPriceCents ?? MAX_PRICE_CENTS } }),
  ...(inStock
    ? {
        RAW: (product: typeof productTable) =>
          sql`${product.currentStock} > ${product.reservedStock}`,
      }
    : {}),
  ...(featured ? { isFeatured: true } : {}),
});

// The largest value the price column holds.
const MAX_PRICE_CENTS = 2_147_483_647;
// Plenty for a page of results, and a bound on how many IDs a search passes on.
const MAX_SEARCH_MATCHES = 200;

export const productsRoutes = {
  getById: storeRoute
    .get("/products/:id")
    .meta({ access: "PUBLIC", tool: true })
    .openAPI({
      summary: "Read one product: its full description, price, stock and rating",
    })
    .params(
      z.object({
        id: z.coerce.number<number>().int().positive().describe("The product's ID"),
      }),
    )
    .handler(async ({ params, context }) =>
      resolveLocalizedFields(
        await getProductDetail(context.db, context.storage, { id: params.id }),
        context.locale,
      ),
    ),

  getBySlug: storeRoute
    .get("/products/by-slug/:slug")
    .meta({ access: "PUBLIC" })
    .params(z.object({ slug: z.string().min(1).max(255) }))
    .handler(async ({ params, context }) =>
      resolveLocalizedFields(
        await getProductDetail(context.db, context.storage, { slug: params.slug }),
        context.locale,
      ),
    ),

  // The cart knows only SKUs. Products that are gone are left out.
  getBySkus: storeRoute
    .get("/products/by-sku")
    .meta({ access: "PUBLIC" })
    .query(z.object({ skus: z.array(z.string()).max(100) }))
    .handler(async ({ query, context }) => {
      const products = await context.db.query.product.findMany({
        where: activeStorefrontProductWhere({ skus: query.skus }),
        with: { ...productWith, images: FIRST_LINKED_IMAGE_SELECT },
      });

      return resolveLocalizedFields(
        products.map((product) => toProductSummary(context.storage, product, undefined)),
        context.locale,
      );
    }),

  list: storeRoute
    .get("/products")
    .meta({ access: "PUBLIC", tool: true })
    .openAPI({
      summary:
        "Search the store's products. Returns one page with prices in cents, stock and ratings",
    })
    .query(ProductListSearch)
    .handler(async ({ query, context }) => {
      const { db, storage, search, locale } = context;
      const { q, page } = query;

      const matchedIds = q
        ? (await search.search({ q, locale, limit: MAX_SEARCH_MATCHES })).results.products.map(
            (product) => product.id,
          )
        : undefined;
      // Best matches first unless the visitor chose an order.
      const sort = query.sort ?? (matchedIds ? undefined : "newest");

      const visible = await db.query.product.findMany({
        where: productListWhere(query, matchedIds),
        columns: { id: true },
        ...(sort ? { orderBy: sortOrders[sort] } : {}),
      });
      const visibleIds = visible.map((product) => product.id);
      const reviewSummaries = await getReviewSummaryMap(db, "PRODUCT", visibleIds);
      if (sort === "rating") {
        const rating = (id: number) => reviewSummaries.get(id)?.avgRating ?? 0;
        visibleIds.sort((a, b) => rating(b) - rating(a));
      }
      const sortedIds = sort
        ? visibleIds
        : (matchedIds ?? []).filter((id) => visibleIds.includes(id));
      const pageIds = sortedIds.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

      const products = await db.query.product.findMany({
        where: { id: { in: pageIds } },
        with: { ...productWith, images: FIRST_LINKED_IMAGE_SELECT },
      });

      return resolveLocalizedFields(
        {
          total: sortedIds.length,
          pageCount: Math.ceil(sortedIds.length / PAGE_SIZE),
          items: pageIds.flatMap((id) => {
            const product = products.find((candidate) => candidate.id === id);
            return product ? [toProductSummary(storage, product, reviewSummaries.get(id))] : [];
          }),
        },
        locale,
      );
    }),
};
