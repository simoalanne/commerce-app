import { createApp, createClient } from "@better-rest/server";

import type { AppContext } from "@/server/context.ts";
import { sendErrors } from "@/server/interceptors.ts";
import { adminRouter, storeRouter } from "@/server/routers.ts";

import { db, jobQueue } from "./database.ts";
import { createTestContext } from "./test-context.ts";

type TestClientOptions = {
  /** The signed-in user, if any. */
  userId?: string;
  deps?: Partial<AppContext>;
};

const createAppFetch = (
  router: typeof storeRouter | typeof adminRouter,
  { userId, deps }: TestClientOptions,
) => {
  const context = createTestContext({
    db,
    jobQueue,
    auth: { getUserId: async () => userId ?? null },
    ...deps,
  });
  return createApp(
    { router },
    {
      context: (request) => ({ ...context, headers: request.headers }),
      interceptors: [sendErrors],
    },
  ).fetch;
};

// Run the routes in process through app.fetch, so requests go through
// validation, middleware and error handling like over HTTP. Real database,
// transactions and job queue; anything that talks to the outside world is
// stubbed per test.
export const createStoreClient = (options: TestClientOptions = {}) =>
  createClient(storeRouter, {
    origin: "http://localhost",
    fetch: createAppFetch(storeRouter, options),
  });

export const createAdminClient = (options: TestClientOptions = {}) =>
  createClient(adminRouter, {
    origin: "http://localhost",
    fetch: createAppFetch(adminRouter, options),
  });
