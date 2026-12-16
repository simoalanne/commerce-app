import { createDeps } from "./deps.ts";
import { parseEnv } from "./env.ts";
import { jobHandlers } from "./jobs/handlers.ts";
import { logger } from "./logger.ts";

const start = async () => {
  const env = parseEnv(process.env);
  const { deps, betterAuth, close } = createDeps(env);
  const { jobQueue } = deps;

  // Routes enqueue jobs, which needs the queue started.
  await jobQueue.start();
  await jobQueue.schedule("resetDemo", env.DEMO_MODE ? env.DEMO_RESET_CRON : null);
  await jobQueue.work(jobHandlers, deps);
  logger.info("Started", {
    publicUrl: env.PUBLIC_URL,
    payments: env.PAYMENT_PROVIDERS.join(", "),
    demoMode: env.DEMO_MODE,
  });

  return {
    deps,
    betterAuth,
    stop: async () => {
      await jobQueue.stop();
      await close();
    },
  };
};

// In development Vite loads this module again after every server-side change.
// Keeping the first instance means one set of job workers and one connection
// pool, at the price of a restart when the modules above or a job change.
const store = globalThis as typeof globalThis & { __runtime?: ReturnType<typeof start> };

export const runtime = await (store.__runtime ??= start());
