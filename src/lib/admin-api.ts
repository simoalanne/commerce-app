import { clientInterceptor, createClient } from "@better-rest/core";
import { createTanstackQueryUtils } from "@better-rest/tanstack-query";

import { getAdminContract } from "./admin-contract.ts" with { type: "macro" };

export const ADMIN_SIGN_IN_PATH = "/admin/sign-in";

// A session can end while a page is open. The sign-in page itself asks whether
// there is a session, so it must not be sent to itself.
const signInAgain = clientInterceptor(async ({ request, next }) => {
  const response = await next(request);
  if (response.status === 401 && window.location.pathname !== ADMIN_SIGN_IN_PATH) {
    window.location.assign(ADMIN_SIGN_IN_PATH);
  }
  return response;
});

/**
 * The admin's API. The admin renders only in the browser, so unlike the store
 * it has no in-process client; the origin only lets the module load elsewhere.
 */
const adminClient = createClient(getAdminContract(), {
  origin: typeof window === "undefined" ? "http://browser-only" : window.location.origin,
  interceptors: [signInAgain],
});

// Prefixed, because the store has routes of the same names.
export const adminApi = createTanstackQueryUtils(adminClient, { prefix: ["admin"] });
