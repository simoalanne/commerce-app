import { PostgresSearchProvider } from "@/features/catalog/search.ts";

import { createAssistantModel } from "./assistant-model.ts";
import { createAuth } from "./auth.ts";
import type { AppDeps } from "./context.ts";
import { createDb } from "./db/client.ts";
import { createEmailSender } from "./email/email.ts";
import type { Env } from "./env.ts";
import { createJobQueue } from "./jobs/queue.ts";
import { logger } from "./logger.ts";
import { createPaymentProviders } from "./payments/provider.ts";
import { createStorage } from "./storage/storage.ts";

/**
 * The composition root: builds everything that touches the outside world from
 * the environment. The server, scripts and nothing else call it.
 */
export const createDeps = (env: Env) => {
  logger.level = env.LOG_LEVEL === "silent" ? "error" : env.LOG_LEVEL;
  logger.silent = env.LOG_LEVEL === "silent";

  const db = createDb(env.DATABASE_URL);
  const storage = createStorage(env);
  const betterAuth = createAuth({ db, env });

  const deps: AppDeps = {
    env,
    db,
    storage,
    search: new PostgresSearchProvider({ db, storage }),
    email: createEmailSender(env),
    payments: createPaymentProviders(env),
    jobQueue: createJobQueue(env.DATABASE_URL),
    assistantModel: createAssistantModel(env),
    auth: {
      getUserId: async (headers) => (await betterAuth.api.getSession({ headers }))?.user.id ?? null,
    },
  };

  return { deps, betterAuth, close: () => db.$client.end() };
};
