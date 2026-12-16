import { createApp } from "@better-rest/server";

import { reportErrors, sendErrors } from "./interceptors.ts";
import { rateLimit } from "./rate-limit.ts";
import { adminRouter, storeRouter } from "./routers.ts";
import { runtime } from "./runtime.ts";

export const api = createApp(
  { store: storeRouter, admin: adminRouter },
  {
    context: (request) => ({ ...runtime.deps, headers: request.headers }),
    interceptors: [sendErrors, reportErrors, rateLimit],
  },
);
