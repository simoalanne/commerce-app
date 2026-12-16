import { createFileRoute, stripSearchParams } from "@tanstack/react-router";

import { ProductListPage } from "@/features/catalog/ui/product-list-page.tsx";
import { ProductListUrl, splitSlugs } from "@/features/catalog/ui/product-list-url.ts";
import { translate } from "@/lib/i18n.ts";
import { pageMetadata } from "@/lib/page-metadata.ts";
import { storeApi } from "@/lib/store-api.ts";

/** Undefined when nothing is selected. Slugs that do not exist are left out. */
const findIds = (options: { id: number; slug: string }[], value: string | undefined) => {
  const selected = splitSlugs(value);
  const ids = options.filter(({ slug }) => selected.includes(slug)).map(({ id }) => id);
  return ids.length > 0 ? ids : undefined;
};

const toCents = (amount: number | undefined) => (amount === undefined ? undefined : amount * 100);

export const Route = createFileRoute("/_store/products/")({
  validateSearch: ProductListUrl,
  search: { middlewares: [stripSearchParams({ page: 1 })] },
  loaderDeps: ({ search }) => search,
  loader: async ({ context: { queryClient }, deps: url }) => {
    const [{ body: categories }, { body: vendors }] = await Promise.all([
      queryClient.ensureQueryData(storeApi.categories.getAll.queryOptions()),
      queryClient.ensureQueryData(storeApi.vendors.getAll.queryOptions()),
    ]);
    const categoryIds = findIds(categories, url.category);
    const { body: products } = await queryClient.ensureQueryData(
      storeApi.products.list.queryOptions({
        request: {
          query: {
            q: url.q || undefined,
            categories: categoryIds,
            vendors: findIds(vendors, url.vendor),
            minPriceCents: toCents(url.min),
            maxPriceCents: toCents(url.max),
            inStock: url.stock ? "true" : undefined,
            sort: url.sort,
            page: url.page,
          },
        },
      }),
    );
    // One category is a page of its own; several are a filter.
    const category =
      categoryIds?.length === 1 ? categories.find(({ id }) => id === categoryIds[0]) : undefined;

    return { products, categories, vendors, title: category?.name ?? translate("products.title") };
  },
  head: ({ match, loaderData }) =>
    pageMetadata({
      settings: match.context.settings,
      title: loaderData?.title ?? translate("products.title"),
      path: "/products",
    }),
  component: () => <ProductListPage {...Route.useLoaderData()} url={Route.useSearch()} />,
});
