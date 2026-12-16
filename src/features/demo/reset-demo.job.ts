import type { AppDeps } from "@/server/context.ts";
import { logger } from "@/server/logger.ts";

import { seedDemo } from "./seed-demo.ts";

/** Scheduled in demo mode: undoes what visitors did. */
export const resetDemo = async (_: unknown, deps: AppDeps) => {
  // The schedule is removed outside demo mode, but an enqueued run may be left.
  if (!deps.env.DEMO_MODE) return;

  await seedDemo(deps);
  logger.info("Demo data reset", { tag: "reset-demo" });
};
