// Replaces the catalog, orders and content with demo data.
import { seedDemo } from "@/features/demo/seed-demo.ts";
import { getSettings } from "@/features/settings/settings.ts";

import { withDeps } from "./with-deps.ts";

await withDeps(async (deps) => {
  if (deps.env.NODE_ENV === "production" && !deps.env.DEMO_MODE) {
    throw new Error("Refusing to seed in production without DEMO_MODE=true: it deletes all orders");
  }
  await getSettings(deps.db);
  const { products } = await seedDemo(deps);
  console.info(`Seeded ${products} products, promotion code WELCOME10 and an order history.`);
});
