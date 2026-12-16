import { sql } from "drizzle-orm";
import type { LucideIcon } from "lucide-react";

import { calculateOrderPricing } from "@/features/checkout/order-pricing.ts";
import { getInvoiceDetails, getSettings } from "@/features/settings/settings.ts";
import { slugify } from "@/lib/slugify.ts";
import type { AppDeps } from "@/server/context.ts";
import type { Db } from "@/server/db/client.ts";
import {
  categoryTable,
  imageTable,
  legalDocumentTable,
  orderItemTable,
  orderTable,
  productImageTable,
  productSearchDocumentTable,
  productTable,
  productTagTable,
  promotionCodeTable,
  refundItemTable,
  refundTable,
  reviewTable,
  tagTable,
  vendorImageTable,
  vendorTable,
} from "@/server/db/schema.ts";

import {
  categories,
  customers,
  legalDocuments,
  products,
  promotionCodes,
  reviews,
  vendorReviews,
  vendors,
} from "./catalog-data.ts";
import { createProductImage } from "./product-image.ts";

const en = <T extends string | string[]>(value: T) => ({ en: value });

const DAY_MS = 24 * 60 * 60 * 1000;
const ORDER_HISTORY_DAYS = 75;

// The same "random" history on every seed, so screenshots and tests are stable.
const createRandom = (seed: number) => () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};

const single = <T>(rows: T[]): T => {
  const [row] = rows;
  if (!row) throw new Error("Insert returned no row");
  return row;
};

/** Deletes everything the seed creates, and what visitors added to it. */
export const clearStore = async (tx: Db) => {
  // Order numbers are never reused: a job or cookie of an old order must not
  // act on a new one.
  await tx.execute(
    sql`TRUNCATE ${orderTable}, ${reviewTable}, ${refundTable} CONTINUE IDENTITY CASCADE`,
  );
  // Everything else starts over with the same IDs, so links and carts keep working.
  await tx.execute(sql`
    TRUNCATE ${productTable}, ${categoryTable}, ${vendorTable}, ${imageTable}, ${tagTable},
      ${promotionCodeTable}, ${legalDocumentTable}, ${productSearchDocumentTable}
    RESTART IDENTITY CASCADE
  `);
};

const insertCatalog = async (tx: Db, createImage: CreateImage) => {
  const tagIds = new Map<string, number>();
  for (const [name, color] of [
    ["New", "#15803d"],
    ["Bestseller", "#b45309"],
    ["Limited", "#be123c"],
  ] as const) {
    const tag = single(
      await tx
        .insert(tagTable)
        .values({ name: en(name), color })
        .returning(),
    );
    tagIds.set(name, tag.id);
  }

  const categoryIds = new Map<string, number>();
  for (const { name, icon, hue } of categories) {
    const imageId = await createImage(tx, name, icon, hue);
    const category = single(
      await tx
        .insert(categoryTable)
        .values({ name: en(name), slug: en(slugify(name)), imageId })
        .returning(),
    );
    categoryIds.set(name, category.id);
  }

  const vendorIds = new Map<string, number>();
  for (const { name, slogan, story, tags, icon, hue } of vendors) {
    const imageId = await createImage(tx, name, icon, hue);
    const vendor = single(
      await tx
        .insert(vendorTable)
        .values({
          name,
          slug: slugify(name),
          slogan: en(slogan),
          story: en(story),
          tags: en([...tags]),
          isFeatured: true,
        })
        .returning(),
    );
    await tx.insert(vendorImageTable).values({ vendorId: vendor.id, imageId });
    vendorIds.set(name, vendor.id);
  }

  const inserted: (typeof productTable.$inferSelect & { vendorName: string })[] = [];
  for (const [index, definition] of products.entries()) {
    const { name, prices, tags = [] } = definition;
    const [costPriceCents, salesPriceCents] = prices;
    const vendorId = vendorIds.get(definition.vendor);
    if (!vendorId) throw new Error(`Unknown vendor ${definition.vendor}`);

    const imageId = await createImage(tx, name, definition.icon, definition.hue);
    const product = single(
      await tx
        .insert(productTable)
        .values({
          sku: `DEMO-${String(index + 1).padStart(3, "0")}`,
          slug: en(slugify(name)),
          name: en(name),
          headline: en(definition.headline),
          fullDescription: en(definition.description),
          isFeatured: definition.featured ?? false,
          categoryId: categoryIds.get(definition.category),
          vendorId,
          costPriceCents,
          salesPriceCents,
          currentStock: definition.stock,
          purchaseLimitPerOrder: definition.purchaseLimit ?? 0,
        })
        .returning(),
    );
    await tx.insert(productImageTable).values({ productId: product.id, imageId });
    for (const tag of tags) {
      const tagId = tagIds.get(tag);
      if (tagId) await tx.insert(productTagTable).values({ productId: product.id, tagId });
    }
    inserted.push({ ...product, vendorName: definition.vendor });
  }
  return inserted;
};

type InsertedProducts = Awaited<ReturnType<typeof insertCatalog>>;

// Paid orders of the last weeks, so the admin has something to show.
const insertOrderHistory = async (tx: Db, catalog: InsertedProducts) => {
  const settings = await getSettings(tx);
  const random = createRandom(7);
  const pick = <T>(items: readonly T[]) => {
    const item = items[Math.floor(random() * items.length)];
    if (item === undefined) throw new Error("Nothing to pick from");
    return item;
  };

  for (let day = ORDER_HISTORY_DAYS; day >= 0; day -= 1) {
    // A little more lately, so the charts show growth.
    const orderCount = Math.floor(random() * 2.4 + (ORDER_HISTORY_DAYS - day) / 60);

    for (let index = 0; index < orderCount; index += 1) {
      const createdAt = new Date(
        Math.min(Date.now() - 60_000, Date.now() - day * DAY_MS - random() * 8 * 60 * 60 * 1000),
      ).toISOString();
      const customer = pick(customers);
      const items = [...new Set([pick(catalog), pick(catalog), pick(catalog)])].map((product) => ({
        product,
        quantity: 1 + Math.floor(random() * 2),
      }));
      const pricing = calculateOrderPricing({
        itemsSubtotalCents: items.reduce(
          (total, { product, quantity }) => total + product.salesPriceCents * quantity,
          0,
        ),
        vatRate: settings.vatRate,
      });

      const order = single(
        await tx
          .insert(orderTable)
          .values({
            itemsSubtotalCents: pricing.itemsSubtotalCents,
            chargedTotalCents: pricing.chargedTotalCents,
            vatRate: pricing.vatRate,
            includedVatCents: pricing.includedVatCents,
            status: day < 1 ? "PAID" : "SHIPPED",
            paymentProvider: "TEST",
            paymentId: `test_seed_${crypto.randomUUID()}`,
            orderDetails: {
              customer: { name: customer.name, email: customer.email, phone: "+358401234567" },
              shippingAddress: {
                line1: "1 Example Street",
                line2: null,
                postalCode: customer.postalCode,
                city: customer.city,
                country: "FI",
              },
            },
            invoiceDetails: getInvoiceDetails(settings),
            paidAt: createdAt,
            createdAt,
          })
          .returning(),
      );
      const orderItems = await tx
        .insert(orderItemTable)
        .values(
          items.map(({ product, quantity }) => ({
            orderId: order.id,
            sku: product.sku,
            name: product.name.en ?? product.sku,
            quantity,
            unitCostPriceCents: product.costPriceCents,
            unitSalesPriceCents: product.salesPriceCents,
            productId: product.id,
            vendorId: product.vendorId,
            vendorName: product.vendorName,
          })),
        )
        .returning();

      const [refundedItem] = orderItems;
      if (refundedItem && random() < 0.06) {
        const amountCents = refundedItem.unitSalesPriceCents;
        const refund = single(
          await tx
            .insert(refundTable)
            .values({
              orderId: order.id,
              status: "SUCCEEDED",
              providerRefundId: `test_refund_seed_${crypto.randomUUID()}`,
              totalAmountCents: amountCents,
              reason: "Arrived damaged",
              createdAt,
            })
            .returning(),
        );
        await tx.insert(refundItemTable).values({
          refundId: refund.id,
          orderItemId: refundedItem.id,
          quantity: 1,
          restockQuantity: 0,
          amountCents,
        });
      }
    }
  }
};

const insertContent = async (tx: Db, catalog: InsertedProducts) => {
  for (const [index, review] of reviews.entries()) {
    const product = catalog.find(({ name }) => name.en === review.product);
    if (!product) throw new Error(`Unknown product ${review.product}`);
    // Out of order, so that the latest ones are about different products.
    const age = ((index * 3) % reviews.length) * 5 + 2;
    const createdAt = new Date(Date.now() - age * DAY_MS).toISOString();

    await tx.insert(reviewTable).values({
      kind: "PRODUCT",
      productId: product.id,
      reviewerName: review.name ?? "Anonymous customer",
      showReviewerName: review.name !== null,
      isVerified: true,
      // One waits for an admin's decision.
      status: index === reviews.length - 1 ? "PENDING" : "APPROVED",
      rating: review.rating,
      comment: review.comment,
      createdAt,
      updatedAt: createdAt,
    });
  }

  for (const [index, review] of vendorReviews.entries()) {
    const vendorId = catalog.find(({ vendorName }) => vendorName === review.vendor)?.vendorId;
    if (!vendorId) throw new Error(`Unknown vendor ${review.vendor}`);
    const createdAt = new Date(Date.now() - (index * 9 + 4) * DAY_MS).toISOString();

    await tx.insert(reviewTable).values({
      kind: "VENDOR",
      vendorId,
      reviewerName: review.name,
      showReviewerName: true,
      isVerified: true,
      status: "APPROVED",
      rating: review.rating,
      comment: review.comment,
      createdAt,
      updatedAt: createdAt,
    });
  }

  await tx.insert(promotionCodeTable).values([...promotionCodes]);
  for (const { key, title, content } of legalDocuments) {
    await tx.insert(legalDocumentTable).values({ key, title: en(title), content: en(content) });
  }
};

type CreateImage = (tx: Db, label: string, icon: LucideIcon, hue: number) => Promise<number>;

/**
 * Replaces the catalog, stock, orders, reviews and content with demo data.
 * Users, admins, settings and the action log are kept.
 */
export const seedDemo = async ({
  db,
  storage,
  search,
}: Pick<AppDeps, "db" | "storage" | "search">) => {
  const createImage: CreateImage = async (tx, label, icon, hue) => {
    const storageKey = `demo/${slugify(label)}.svg`;
    await storage.putObject({
      objectKey: storageKey,
      body: createProductImage(icon, hue),
      contentType: "image/svg+xml",
      cacheControl: "public, max-age=86400",
    });
    const image = single(
      await tx
        .insert(imageTable)
        .values({ name: label, alt: en(label), storageKey })
        .returning(),
    );
    return image.id;
  };

  // One transaction: visitors see either the old data or the new.
  const catalog = await db.transaction(async (tx) => {
    await clearStore(tx);
    const inserted = await insertCatalog(tx, createImage);
    await insertOrderHistory(tx, inserted);
    await insertContent(tx, inserted);
    return inserted;
  });
  await search.invalidateIndex({ productIds: catalog.map((product) => product.id) });

  return { products: catalog.length };
};
