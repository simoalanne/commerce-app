import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import * as z from "zod";

import { ProductListPage } from "@/features/catalog/ui/product-list-page.tsx";
import { translate } from "@/lib/i18n.ts";
import { pageMetadata } from "@/lib/page-metadata.ts";
import { storeApi } from "@/lib/store-api.ts";

// Everything on the page is in the URL. A value that makes no sense is ignored
// rather than an error, since people edit and share addresses.
const ProductListSearch = z.object({
  q: z.string().trim().max(100).optional().catch(undefined),
  category: z.string().optional().catch(undefined),
  sort: z.enum(["newest", "price-asc", "price-desc"]).optional().catch(undefined),
  page: z.int().positive().catch(1).default(1),
});

export const Route = createFileRoute("/_store/products/")({
  validateSearch: ProductListSearch,
  search: { middlewares: [stripSearchParams({ page: 1 })] },
  loaderDeps: ({ search }) => search,
  loader: async ({ context: { queryClient }, deps: { q, category: slug, sort, page } }) => {
    const { body: categories } = await queryClient.ensureQueryData(
      storeApi.categories.getAll.queryOptions(),
    );
    const category = categories.find((candidate) => candidate.slug === slug);
    const { body: products } = await queryClient.ensureQueryData(
      storeApi.products.list.queryOptions({
        request: { query: { q: q || undefined, category: category?.id, sort, page } },
      }),
    );
    return { products, categories, category };
  },
  head: ({ match, loaderData }) =>
    pageMetadata({
      settings: match.context.settings,
      title: loaderData?.category?.name ?? translate("products.title"),
      path: "/products",
    }),
  component: () => <ProductListPage {...Route.useLoaderData()} search={Route.useSearch()} />,
});
