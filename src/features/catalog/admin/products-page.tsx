import type { InferClientResponse } from "@better-rest/core";
import { getRouteApi } from "@tanstack/react-router";
import { XIcon } from "lucide-react";

import { ButtonLink } from "@/components/button-link.tsx";
import { EntityPage } from "@/components/entity-page.tsx";
import { Badge } from "@/components/shadcn/badge";
import { storefrontTableColumns } from "@/components/storefront-fields.tsx";
import { useSettings } from "@/features/settings/use-settings.ts";
import { adminApi } from "@/lib/admin-api.ts";
import { formatMoney } from "@/lib/money.ts";

import { ProductForm } from "./product-form.tsx";

const productsRoute = getRouteApi("/admin/_app/products");

type ProductRow = InferClientResponse<typeof adminApi.products.getAll.fetch>["body"][number];

export function ProductsPage() {
  const { currency } = useSettings();
  const { vendorId } = productsRoute.useSearch();

  return (
    <EntityPage
      list={adminApi.products.getAll.queryOptions({ select: (response) => response.body })}
      detail={(id) =>
        adminApi.products.getById.queryOptions({
          request: { params: { id } },
          select: (response) => response.body,
        })
      }
      remove={adminApi.products.delete.mutationOptions()}
      DialogContent={ProductForm}
      labels={{ singular: "Product", plural: "Products" }}
      getEntityName={(product) => product.name}
      searchableColumnIds={["name"]}
      initialSorting={[{ id: "id", desc: true }]}
      invalidateOnChange={[adminApi.products.getOptionsForForm.key()]}
      transformData={(products) =>
        vendorId ? products.filter((product) => product.vendorId === vendorId) : products
      }
      renderToolbar={() =>
        vendorId ? (
          <Badge variant="secondary">
            Vendor #{vendorId}
            <ButtonLink
              to="/admin/products"
              variant="ghost"
              size="icon-xs"
              aria-label="Show products of all vendors"
            >
              <XIcon />
            </ButtonLink>
          </Badge>
        ) : null
      }
      columns={() => [
        {
          accessorKey: "id",
          header: "ID",
          cell: ({ row }) => <span className="font-medium">#{row.original.id}</span>,
        },
        { accessorKey: "vendorId", header: "Vendor ID" },
        {
          id: "name",
          accessorFn: (row) => `${row.name} ${row.sku}`.trim(),
          header: "Name",
          cell: ({ row }) => (
            <div className="flex flex-col">
              <span>{row.original.name}</span>
              <span className="text-xs text-muted-foreground">{row.original.sku}</span>
            </div>
          ),
        },
        {
          accessorKey: "salesPriceCents",
          header: "Sales price",
          cell: ({ row }) => formatMoney(row.original.salesPriceCents, currency),
        },
        { accessorKey: "currentStock", header: "Stock" },
        {
          accessorKey: "purchaseLimitPerOrder",
          header: "Limit",
          cell: ({ row }) =>
            row.original.purchaseLimitPerOrder > 0 ? row.original.purchaseLimitPerOrder : "None",
        },
        ...storefrontTableColumns<ProductRow>(),
        {
          id: "imageCount",
          accessorFn: (row) => row.images.length,
          header: "Images",
        },
      ]}
    />
  );
}
