import type { QueryClient } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  HeadContent,
  Outlet,
  Scripts,
  useRouterState,
} from "@tanstack/react-router";

import { Toaster } from "@/components/shadcn/toast";
import { TooltipProvider } from "@/components/shadcn/tooltip";
import { brandingStyles } from "@/features/settings/branding.ts";
import { storeApi } from "@/lib/store-api.ts";

import globalStyles from "../globals.css?url";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  // In the context, so that every page's loader and `head` can use them.
  beforeLoad: async ({ context: { queryClient } }) => {
    const { body: settings } = await queryClient.ensureQueryData(
      storeApi.settings.get.queryOptions({ staleTime: Infinity }),
    );
    return { settings };
  },
  loader: ({ context: { settings } }) => ({ settings }),
  head: ({ loaderData }) => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: loaderData?.settings.storeName },
      { name: "description", content: loaderData?.settings.tagline },
    ],
    links: [
      { rel: "stylesheet", href: globalStyles },
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
    ],
    styles: loaderData ? [{ children: brandingStyles(loaderData.settings) }] : [],
  }),
  component: RootDocument,
});

function RootDocument() {
  const isAdmin = useRouterState({
    select: ({ location }) => /^\/admin(\/|$)/.test(location.pathname),
  });

  return (
    <html lang="en" data-theme={isAdmin ? "admin" : "store"}>
      <head>
        <HeadContent />
      </head>
      <body>
        <Toaster>
          <TooltipProvider>
            <Outlet />
          </TooltipProvider>
        </Toaster>
        <Scripts />
      </body>
    </html>
  );
}
