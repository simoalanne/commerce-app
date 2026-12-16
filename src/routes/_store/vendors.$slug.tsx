import { RouteError } from "@better-rest/core";
import { createFileRoute, notFound } from "@tanstack/react-router";

import { VendorNotFound } from "@/features/catalog/ui/vendor-not-found.tsx";
import { VendorPage } from "@/features/catalog/ui/vendor-page.tsx";
import { pageMetadata } from "@/lib/page-metadata.ts";
import { storeApi } from "@/lib/store-api.ts";

export const Route = createFileRoute("/_store/vendors/$slug")({
  staticData: { hasHero: true },
  loader: async ({ context: { queryClient }, params: { slug } }) => {
    const { body: vendor } = await queryClient
      .ensureQueryData(storeApi.vendors.getBySlug.queryOptions({ request: { params: { slug } } }))
      .catch((error: unknown) => {
        throw error instanceof RouteError && error.status === 404 ? notFound() : error;
      });
    const [products, reviews] = await Promise.all([
      queryClient.ensureQueryData(
        storeApi.products.list.queryOptions({ request: { query: { vendors: [vendor.id] } } }),
      ),
      queryClient.ensureQueryData(
        storeApi.vendors.getReviews.queryOptions({ request: { params: { id: vendor.id } } }),
      ),
    ]);
    return { vendor, products: products.body, reviews: reviews.body };
  },
  head: ({ match, loaderData }) =>
    loaderData
      ? pageMetadata({
          settings: match.context.settings,
          title: loaderData.vendor.name,
          description: loaderData.vendor.slogan,
          path: `/vendors/${loaderData.vendor.slug}`,
          imageUrl: loaderData.vendor.imageUrl,
        })
      : {},
  component: () => <VendorPage {...Route.useLoaderData()} />,
  notFoundComponent: VendorNotFound,
});
