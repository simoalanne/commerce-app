// Route modules are imported at build time without an environment (contract
// extraction), so everything with side effects is imported as a type and
// provided per request as initial context.
import { route, RouteError } from "@better-rest/server";

import { type AccessLevel, resolveViewer } from "./access.ts";
import type { AppContext } from "./context.ts";
import type { Db } from "./db/client.ts";
import { adminActionLogTable } from "./db/schema.ts";
import { Forbidden, RateLimitExceeded, Unauthorized } from "./errors.ts";
import type { EnqueueJob } from "./jobs/queue.ts";
import { resolveSupportedLocale } from "./locale.ts";
import type { RateLimitPolicy } from "./rate-limit.ts";

declare module "@better-rest/server" {
  interface DefaultMeta {
    /** Who may call the route. Admins only when not set. */
    access?: AccessLevel;
    rateLimit?: RateLimitPolicy;
    /** Offers the route to the shopping assistant and over MCP. */
    tool?: boolean;
  }
}

const baseRoute = route
  .$context<AppContext>()
  .error(Unauthorized)
  .error(Forbidden)
  .error(RateLimitExceeded)
  .use(async ({ context, route, next }) =>
    next({
      context: {
        viewer: await resolveViewer(context, route.meta?.access ?? "ADMIN"),
        locale: resolveSupportedLocale(context.headers.get("accept-language")),
      },
    }),
  );

/** Routes beside the store and the admin, such as the assistant. Set `access`. */
export const apiRoute = baseRoute.prefix("/api");

const storePrefix = "/api/store";

// The handler runs in one transaction: context.db is the transaction, and
// context.enqueueJob writes jobs that become visible on commit. Use the Tx
// builders for writes; use the plain ones for reads and for routes that call
// external services, which must not hold a transaction open.
const withTransaction = baseRoute.use(({ context, next }) =>
  context.db.transaction((tx) => {
    const enqueueJob: EnqueueJob = (job) => context.jobQueue.enqueue(tx, job);
    return next({ context: { db: tx, enqueueJob } });
  }),
);

/** Store routes. Set `access`: without it only admins may call them. */
export const storeRoute = baseRoute.prefix(storePrefix);
export const storeTxRoute = withTransaction.prefix(storePrefix);

/** Store routes of the signed-in customer, as `context.customer`. */
export const customerRoute = storeRoute
  .meta({ access: "CUSTOMER" })
  .use(({ context: { viewer }, next }) => {
    if (!viewer.customer) throw new Unauthorized();
    return next({ context: { customer: viewer.customer } });
  });
export const customerTxRoute = storeTxRoute
  .meta({ access: "CUSTOMER" })
  .use(({ context: { viewer }, next }) => {
    if (!viewer.customer) throw new Unauthorized();
    return next({ context: { customer: viewer.customer } });
  });

/** Admin routes, with the caller as `context.admin`. */
export const adminRoute = baseRoute.prefix("/api/admin").use(({ context: { viewer }, next }) => {
  if (!viewer.admin) throw new Forbidden();
  return next({ context: { admin: viewer.admin } });
});

// Runs in a transaction like storeTxRoute, and logs the admin action: the
// admin, route, params, body and outcome. The log commits with the change; a
// failed action rolls back and is logged after.
export const adminTxRoute = adminRoute.use(async ({ context, route, params, body, next }) => {
  const log = (db: Db, status: number, result: unknown) =>
    db.insert(adminActionLogTable).values({
      adminAccountId: context.admin.id,
      route: `${route.method} ${route.path}`,
      params,
      body,
      status,
      result,
    });

  try {
    return await context.db.transaction(async (tx) => {
      const enqueueJob: EnqueueJob = (job) => context.jobQueue.enqueue(tx, job);
      const response = await next({ context: { db: tx, enqueueJob } });
      await log(tx, response.status, response.body);
      return response;
    });
  } catch (error) {
    await log(
      context.db,
      error instanceof RouteError ? error.status : 500,
      error instanceof RouteError ? { code: error.code, data: error.data } : null,
    );
    throw error;
  }
});
