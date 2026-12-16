import { and, eq } from "drizzle-orm";

import { productTable, vendorTable } from "@/server/db/schema.ts";

type ProductScopeInput = {
  productId?: number | null;
  productIds?: number[];
  skus?: string[];
};

export const activeStorefrontVendorWhere = ({ vendorId }: { vendorId?: number | null } = {}) => ({
  storefrontVisibility: "ACTIVE" as const,
  ...(vendorId != null ? { id: vendorId } : {}),
});

export const activeStorefrontProductWhere = ({
  productId,
  productIds,
  skus,
}: ProductScopeInput = {}) => ({
  storefrontVisibility: "ACTIVE" as const,
  ...(productId != null ? { id: productId } : {}),
  ...(productIds ? { id: { in: productIds } } : {}),
  ...(skus ? { sku: { in: skus } } : {}),
  vendor: activeStorefrontVendorWhere(),
});

/** The same rule for core queries that join product and vendor. */
export const activeStorefrontProductAndVendor = () =>
  and(
    eq(productTable.storefrontVisibility, "ACTIVE"),
    eq(vendorTable.storefrontVisibility, "ACTIVE"),
  );
