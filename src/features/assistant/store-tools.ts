import { createToolsFromRoutes } from "@better-rest/server";

import { storeRouter } from "@/server/routers.ts";

/**
 * The store's routes marked with `.meta({ tool: true })`, for the assistant and
 * MCP. Names, descriptions and arguments come from the routes.
 */
export const storeTools = createToolsFromRoutes(storeRouter).filter(
  ({ route }) => route.meta?.tool === true,
);
