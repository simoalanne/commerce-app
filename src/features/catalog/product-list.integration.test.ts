import { createApp } from "@better-rest/server";

import { sendErrors } from "@/server/interceptors.ts";
import { db } from "@/server/testing/database.ts";
import { createCategory, createProduct, createVendor } from "@/server/testing/factories.ts";
import { createTestContext, testStorage } from "@/server/testing/test-context.ts";

import { productsRoutes } from "./products.store.routes.ts";
import { vendorsRoutes } from "./vendors.store.routes.ts";

const context = createTestContext({ db, storage: testStorage });
const app = createApp(
  { products: productsRoutes, vendors: vendorsRoutes },
  { context, interceptors: [sendErrors] },
);

const listIds = async (query: string) => {
  const response = await app.fetch(new Request(`http://localhost/api/store/products?${query}`));
  expect(response.status).toBe(200);
  const body = (await response.json()) as { items: { id: number }[] };
  return body.items.map(({ id }) => id);
};

describe("product list filters", () => {
  it("combines vendors, categories, prices and stock", async () => {
    const [vendor, otherVendor] = [await createVendor(), await createVendor()];
    const [pantry, kitchen] = [await createCategory(), await createCategory()];
    const create = (overrides: Parameters<typeof createProduct>[0]) =>
      createProduct({ vendorId: vendor.id, categoryId: pantry.id, ...overrides });

    const cheap = await create({ salesPriceCents: 500, currentStock: 5, reservedStock: 0 });
    const reserved = await create({ salesPriceCents: 1500, currentStock: 2, reservedStock: 2 });
    const expensive = await create({
      salesPriceCents: 9000,
      currentStock: 5,
      reservedStock: 0,
      categoryId: kitchen.id,
    });
    const other = await create({ salesPriceCents: 700, currentStock: 5, vendorId: otherVendor.id });

    const both = `vendors=${vendor.id}&vendors=${otherVendor.id}&sort=price-asc`;
    expect(await listIds(both)).toEqual([cheap.id, other.id, reserved.id, expensive.id]);

    const one = `vendors=${vendor.id}&sort=price-asc`;
    expect(await listIds(one)).toEqual([cheap.id, reserved.id, expensive.id]);
    expect(await listIds(`${one}&categories=${kitchen.id}`)).toEqual([expensive.id]);
    expect(await listIds(`${one}&minPriceCents=1500`)).toEqual([reserved.id, expensive.id]);
    expect(await listIds(`${one}&maxPriceCents=1500`)).toEqual([cheap.id, reserved.id]);
    // Everything in stock is reserved by someone who is paying.
    expect(await listIds(`${one}&inStock=true`)).toEqual([cheap.id, expensive.id]);
  });
});

describe("vendor by slug", () => {
  it("finds active vendors only", async () => {
    const active = await createVendor();
    const hidden = await createVendor({ storefrontVisibility: "INACTIVE" });
    const get = (slug: string) =>
      app.fetch(new Request(`http://localhost/api/store/vendors/by-slug/${slug}`));

    expect(await (await get(active.slug)).json()).toMatchObject({
      id: active.id,
      story: "Test story",
    });
    expect((await get(hidden.slug)).status).toBe(404);
  });
});
