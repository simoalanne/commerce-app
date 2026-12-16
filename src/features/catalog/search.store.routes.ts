import * as z from "zod";

import { storeRoute } from "@/server/base.ts";

const searchQuery = z.object({
  q: z.string().min(2, "Search query must be at least 2 characters"),
});

export const searchRoutes = {
  query: storeRoute
    .get("/search")
    .meta({ access: "PUBLIC" })
    .query(searchQuery)
    .handler(async ({ query, context }) => {
      return await context.search.search({
        q: query.q,
        locale: context.locale,
        limit: 10,
      });
    }),

  getInitialData: storeRoute
    .get("/search/initialData")
    .meta({ access: "PUBLIC" })
    .handler(async ({ context }) => {
      return await context.search.getInitialData({
        locale: context.locale,
        limit: 10,
      });
    }),
};
