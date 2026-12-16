import { useQuery } from "@tanstack/react-query";

import { type ProductSummary, storeApi } from "@/lib/store-api.ts";

import type { Cart } from "./cart.ts";

type CartLine = {
  sku: string;
  quantity: number;
  unitPriceCents: number;
  /** Undefined while loading, null when the product is gone. */
  product: ProductSummary | null | undefined;
};

/** The cart's items with their products' current name, image, price and stock. */
export const useCartLines = (cart: Cart) => {
  // Sorted, so that quantities and order do not change the query.
  const skus = Object.keys(cart).toSorted();
  const { data: products, isPending } = useQuery(
    storeApi.products.getBySkus.queryOptions({
      request: { query: { skus } },
      select: (response) => response.body,
      enabled: skus.length > 0,
      // Keeps the list in place while an item is added or removed.
      placeholderData: (previous) => previous,
    }),
  );

  const lines = Object.entries(cart).map(([sku, item]): CartLine => {
    const product = products?.find((candidate) => candidate.sku === sku);
    return { sku, ...item, product: product ?? (products ? null : undefined) };
  });
  const subtotalCents = lines.reduce(
    (total, { product, quantity, unitPriceCents }) =>
      product === null ? total : total + (product?.priceCents ?? unitPriceCents) * quantity,
    0,
  );

  return { lines, subtotalCents, isLoading: skus.length > 0 && isPending };
};
