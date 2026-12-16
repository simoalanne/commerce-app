import { RouteError } from "@better-rest/core";
import { createFileRoute, notFound } from "@tanstack/react-router";

import { ProductNotFound } from "@/features/catalog/ui/product-not-found.tsx";
import { ProductPage } from "@/features/catalog/ui/product-page.tsx";
import { productStructuredData } from "@/features/catalog/ui/product-structured-data.ts";
import { pageMetadata } from "@/lib/page-metadata.ts";
import { storeApi } from "@/lib/store-api.ts";

export const Route = createFileRoute("/_store/products/$slug")({
  loader: async ({ context: { queryClient }, params: { slug } }) => {
    const { body: product } = await queryClient
      .ensureQueryData(storeApi.products.getBySlug.queryOptions({ request: { params: { slug } } }))
      .catch((error: unknown) => {
        throw error instanceof RouteError && error.status === 404 ? notFound() : error;
      });
    const [reviews, sameCategory] = await Promise.all([
      queryClient.ensureQueryData(
        storeApi.reviews.getByProduct.queryOptions({
          request: { params: { productId: product.id } },
        }),
      ),
      product.category
        ? queryClient.ensureQueryData(
            storeApi.products.list.queryOptions({
              request: { query: { categories: [product.category.id] } },
            }),
          )
        : undefined,
    ]);

    return {
      product,
      reviews: reviews.body,
      related: sameCategory?.body.items.filter(({ id }) => id !== product.id) ?? [],
    };
  },
  head: ({ match, loaderData }) => {
    const { settings } = match.context;
    if (!loaderData) return {};
    const { product } = loaderData;

    return {
      ...pageMetadata({
        settings,
        title: product.name,
        description: product.headline,
        path: `/products/${product.slug}`,
        imageUrl: product.imageUrl,
      }),
      scripts: [
        { type: "application/ld+json", children: productStructuredData(product, settings) },
      ],
    };
  },
  component: () => <ProductPage {...Route.useLoaderData()} />,
  notFoundComponent: ProductNotFound,
});
