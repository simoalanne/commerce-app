import { PostgresSearchProvider } from "@/features/catalog/search.ts";
import { db, jobQueue } from "@/server/testing/database.ts";
import { createOrder, createProduct } from "@/server/testing/factories.ts";
import { createTestContext, testEnv, testStorage } from "@/server/testing/test-context.ts";

import { resetDemo } from "./reset-demo.job.ts";
import { clearStore } from "./seed-demo.ts";

const deps = (demoMode: boolean) =>
  createTestContext({
    db,
    jobQueue,
    env: { ...testEnv, DEMO_MODE: demoMode },
    storage: { ...testStorage, putObject: async () => {} },
    search: new PostgresSearchProvider({ db, storage: testStorage }),
  });

// Other tests would find the demo products.
afterAll(() => clearStore(db));

describe("resetDemo", () => {
  it("does nothing outside demo mode", async () => {
    const product = await createProduct();

    await resetDemo({}, deps(false));

    expect(await db.query.product.findFirst({ where: { id: product.id } })).toBeDefined();
  });

  it("restores the catalog, stock and search, and never reuses an order number", async () => {
    await createProduct({ name: { en: "Left by a visitor" } });
    const order = await createOrder({ customerId: null });
    const search = () => deps(true).search.search({ q: "honey", locale: "en" });

    await resetDemo({}, deps(true));

    const products = await db.query.product.findMany({
      columns: { name: true, currentStock: true },
    });
    expect(products.map(({ name }) => name.en)).not.toContain("Left by a visitor");
    expect(products).toContainEqual({ name: { en: "Wildflower Honey" }, currentStock: 40 });
    expect((await search()).results.products.map(({ name }) => name)).toContain("Wildflower Honey");
    const reused = await db.query.order.findFirst({ where: { id: { lte: order.id } } });
    expect(reused).toBeUndefined();
  });
});
