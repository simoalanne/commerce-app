import { createFileRoute } from "@tanstack/react-router";

import { HomePage } from "@/features/catalog/ui/home-page.tsx";
import { pageMetadata } from "@/lib/page-metadata.ts";
import { storeApi } from "@/lib/store-api.ts";

export const Route = createFileRoute("/_store/")({
  loader: async ({ context: { queryClient } }) => {
    const [featured, categories] = await Promise.all([
      queryClient.ensureQueryData(
        storeApi.products.list.queryOptions({ request: { query: { featured: "true" } } }),
      ),
      queryClient.ensureQueryData(storeApi.categories.getAll.queryOptions()),
    ]);
    return { featured: featured.body.items, categories: categories.body };
  },
  head: ({ match }) => pageMetadata({ settings: match.context.settings, path: "/" }),
  component: () => <HomePage {...Route.useLoaderData()} />,
});
