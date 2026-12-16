import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";

import { ErrorState } from "@/components/error-state.tsx";
import { NotFoundState } from "@/components/not-found-state.tsx";

import { routeTree } from "./routeTree.gen.ts";

export const getRouter = () => {
  // One per request on the server, so visitors never share cached data.
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: 60_000, refetchOnWindowFocus: false } },
  });
  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreload: "intent",
    // Loaders fill the query cache, which knows what is fresh.
    defaultPreloadStaleTime: 0,
    defaultErrorComponent: ErrorState,
    defaultNotFoundComponent: NotFoundState,
  });
  setupRouterSsrQueryIntegration({ router, queryClient });
  return router;
};

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
