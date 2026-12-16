import { eq, inArray } from "drizzle-orm";

import { PostgresSearchProvider } from "@/features/catalog/search.ts";
import { supportedLocales } from "@/lib/locales.ts";
import {
  categoryTable,
  productSearchDocumentTable,
  productTable,
  vendorTable,
} from "@/server/db/schema.ts";
import { db } from "@/server/testing/database.ts";
import { createCategory, createVendor, createProduct } from "@/server/testing/factories.ts";
import { testStorage } from "@/server/testing/test-context.ts";

const searchProvider = new PostgresSearchProvider({ db, storage: testStorage });

const createdCategoryIds = new Set<number>();
const createdVendorIds = new Set<number>();
const createdProductIds = new Set<number>();

afterEach(async () => {
  if (createdProductIds.size > 0) {
    await db
      .delete(productSearchDocumentTable)
      .where(inArray(productSearchDocumentTable.productId, [...createdProductIds]));
    await db.delete(productTable).where(inArray(productTable.id, [...createdProductIds]));
    createdProductIds.clear();
  }

  if (createdVendorIds.size > 0) {
    await db.delete(vendorTable).where(inArray(vendorTable.id, [...createdVendorIds]));
    createdVendorIds.clear();
  }

  if (createdCategoryIds.size > 0) {
    await db.delete(categoryTable).where(inArray(categoryTable.id, [...createdCategoryIds]));
    createdCategoryIds.clear();
  }
});

// Short and random: a shared prefix such as a timestamp would make unrelated
// names look alike to trigram similarity.
const uniqueSuffix = () => Math.random().toString(36).slice(2, 8);

const createSearchStoryFixture = async () => {
  const suffix = uniqueSuffix();

  const herbsCategory = await createCategory({
    name: {
      en: "Herbs & Spices",
    },
    slug: {
      en: `herbs-spices-${suffix}`,
    },
  });
  const meatCategory = await createCategory({
    name: { en: "Meat" },
    slug: {
      en: `meat-${suffix}`,
    },
  });
  createdCategoryIds.add(herbsCategory.id);
  createdCategoryIds.add(meatCategory.id);

  const herbVendorSuffix = uniqueSuffix();
  const meatVendorSuffix = uniqueSuffix();

  const herbVendor = await createVendor({
    name: `Lakeside ${herbVendorSuffix}`,
    slug: `lakeside-${suffix}`,
  });
  const meatVendor = await createVendor({
    name: `Hillside Farm ${meatVendorSuffix}`,
    slug: `hillside-farm-${suffix}`,
  });
  createdVendorIds.add(herbVendor.id);
  createdVendorIds.add(meatVendor.id);

  const basil = await createProduct({
    categoryId: herbsCategory.id,
    vendorId: herbVendor.id,
    name: {
      en: "Basil (30g)",
    },
    slug: {
      en: `basil-${suffix}`,
    },
  });
  const coriander = await createProduct({
    categoryId: herbsCategory.id,
    vendorId: herbVendor.id,
    name: {
      en: "Coriander (30g)",
    },
    slug: {
      en: `coriander-${suffix}`,
    },
  });
  const mincedMeat = await createProduct({
    categoryId: meatCategory.id,
    vendorId: meatVendor.id,
    name: {
      en: "Lamb minced meat 500g",
    },
    slug: {
      en: `lamb-minced-meat-${suffix}`,
    },
  });
  createdProductIds.add(basil.id);
  createdProductIds.add(coriander.id);
  createdProductIds.add(mincedMeat.id);

  await searchProvider.invalidateIndex({
    productIds: [basil.id, coriander.id, mincedMeat.id],
  });

  return {
    herbsCategory,
    meatVendor,
    basil,
    coriander,
    mincedMeat,
  };
};

const search = async (q: string) =>
  await searchProvider.search({
    q,
    locale: "en",
    limit: 10,
  });

const listIndexedProductIds = async (productId: number) =>
  (
    await db.query.productSearchDocument.findMany({
      where: { productId },
      columns: { productId: true },
    })
  ).map((document) => document.productId);

describe("PostgresSearchProvider", () => {
  it("indexes visible products through invalidation", async () => {
    const suffix = uniqueSuffix();
    const category = await createCategory({
      name: {
        en: "Index vegetables",
      },
      slug: {
        en: `index-vegetables-${suffix}`,
      },
    });
    createdCategoryIds.add(category.id);
    const vendor = await createVendor({
      name: `Index Farm ${suffix}`,
      slug: `index-farm-${suffix}`,
    });
    createdVendorIds.add(vendor.id);
    const product = await createProduct({
      categoryId: category.id,
      vendorId: vendor.id,
      name: {
        en: "Index carrot",
      },
      slug: {
        en: `index-carrot-${suffix}`,
      },
    });
    createdProductIds.add(product.id);

    await searchProvider.invalidateIndex({ productIds: [product.id] });

    const documents = await listIndexedProductIds(product.id);
    const result = await search("index carrot");

    // One search document per supported locale.
    expect(documents).toStrictEqual(supportedLocales.map(() => product.id));
    expect(result.results.products.map((product) => product.id)).toStrictEqual([product.id]);
    expect(result.total).toBe(1);
  });

  it("removes stale documents when an affected product becomes hidden", async () => {
    const suffix = uniqueSuffix();
    const category = await createCategory({
      name: {
        en: "Cleanup vegetables",
      },
      slug: {
        en: `cleanup-vegetables-${suffix}`,
      },
    });
    createdCategoryIds.add(category.id);
    const vendor = await createVendor({
      name: `Cleanup Farm ${suffix}`,
      slug: `cleanup-farm-${suffix}`,
    });
    createdVendorIds.add(vendor.id);
    const product = await createProduct({
      categoryId: category.id,
      vendorId: vendor.id,
      name: {
        en: "Cleanup carrot",
      },
      slug: {
        en: `cleanup-carrot-${suffix}`,
      },
    });
    createdProductIds.add(product.id);
    await searchProvider.invalidateIndex({ productIds: [product.id] });

    await db
      .update(productTable)
      .set({ storefrontVisibility: "INACTIVE" })
      .where(eq(productTable.id, product.id));
    await searchProvider.invalidateIndex({ productIds: [product.id] });

    const documents = await listIndexedProductIds(product.id);
    const result = await search("cleanup carrot");

    expect(documents).toStrictEqual([]);
    expect(result.results.products).toStrictEqual([]);
    expect(result.total).toBe(0);
  });

  it("returns products when the product text matches", async () => {
    const { mincedMeat } = await createSearchStoryFixture();

    const result = await search("minced");

    expect(result.results.products.map((product) => product.id)).toStrictEqual([mincedMeat.id]);
    expect(result.results.vendors).toStrictEqual([]);
    expect(result.results.categories).toStrictEqual([]);
    expect(result.total).toBe(1);
  });

  it("returns vendor and category cards for partial collection matches without returning their products", async () => {
    const { herbsCategory, meatVendor } = await createSearchStoryFixture();

    const vendorResult = await search("hillside");
    const categoryResult = await search("herb");

    expect(vendorResult.results.products).toStrictEqual([]);
    expect(vendorResult.results.vendors.map((vendor) => vendor.id)).toStrictEqual([meatVendor.id]);
    expect(vendorResult.results.categories).toStrictEqual([]);
    expect(vendorResult.total).toBe(0);

    expect(categoryResult.results.products).toStrictEqual([]);
    expect(categoryResult.results.vendors).toStrictEqual([]);
    expect(categoryResult.results.categories.map((category) => category.id)).toStrictEqual([
      herbsCategory.id,
    ]);
    expect(categoryResult.total).toBe(0);
  });

  it("returns collection products when the vendor or category name matches exactly", async () => {
    const { herbsCategory, meatVendor, basil, coriander, mincedMeat } =
      await createSearchStoryFixture();

    const vendorResult = await search(meatVendor.name);
    const categoryResult = await search("Herbs & Spices");

    expect(vendorResult.results.products.map((product) => product.id)).toStrictEqual([
      mincedMeat.id,
    ]);
    expect(vendorResult.results.vendors.map((vendor) => vendor.id)).toStrictEqual([meatVendor.id]);
    expect(vendorResult.results.categories).toStrictEqual([]);
    expect(vendorResult.total).toBe(1);

    expect(
      categoryResult.results.products
        .map((product) => product.id)
        .sort((left, right) => left - right),
    ).toStrictEqual([basil.id, coriander.id].sort((left, right) => left - right));
    expect(categoryResult.results.vendors).toStrictEqual([]);
    expect(categoryResult.results.categories.map((category) => category.id)).toStrictEqual([
      herbsCategory.id,
    ]);
    expect(categoryResult.total).toBe(2);
  });
});
