import { createFileRoute } from "@tanstack/react-router";

import { HomePage } from "@/features/catalog/ui/home-page.tsx";
import { pageMetadata } from "@/lib/page-metadata.ts";
import { storeApi } from "@/lib/store-api.ts";

export const Route = createFileRoute("/_store/")({
  staticData: { hasHero: true },
  loader: async ({ context: { queryClient } }) => {
    const [featured, categories, vendors, reviews] = await Promise.all([
      queryClient.ensureQueryData(
        storeApi.products.list.queryOptions({ request: { query: { featured: "true" } } }),
      ),
      queryClient.ensureQueryData(storeApi.categories.getAll.queryOptions()),
      queryClient.ensureQueryData(storeApi.vendors.getAll.queryOptions()),
      queryClient.ensureQueryData(storeApi.reviews.list.queryOptions()),
    ]);
    const slug = vendors.body.find((vendor) => vendor.isFeatured)?.slug;
    const vendor = slug
      ? await queryClient.ensureQueryData(
          storeApi.vendors.getBySlug.queryOptions({ request: { params: { slug } } }),
        )
      : undefined;

    return {
      featured: featured.body.items,
      categories: categories.body,
      vendor: vendor?.body,
      reviews: reviews.body,
    };
  },
  head: ({ match }) => pageMetadata({ settings: match.context.settings, path: "/" }),
  component: () => <HomePage {...Route.useLoaderData()} />,
});
