import type { InferClientResponse } from "@better-rest/core";
import { ArrowRightIcon } from "lucide-react";

import { ButtonLink } from "@/components/button-link.tsx";
import { EntityPage } from "@/components/entity-page.tsx";
import { storefrontTableColumns } from "@/components/storefront-fields.tsx";
import { adminApi } from "@/lib/admin-api.ts";

import { VendorForm } from "./vendor-form.tsx";

type VendorRow = InferClientResponse<typeof adminApi.vendors.getAll.fetch>["body"][number];

export function VendorsPage() {
  return (
    <EntityPage
      list={adminApi.vendors.getAll.queryOptions({ select: (response) => response.body })}
      detail={(id) =>
        adminApi.vendors.getById.queryOptions({
          request: { params: { id } },
          select: (response) => response.body,
        })
      }
      remove={adminApi.vendors.delete.mutationOptions()}
      DialogContent={VendorForm}
      labels={{ singular: "Vendor", plural: "Vendors" }}
      getEntityName={(vendor) => vendor.name}
      invalidateOnChange={[
        adminApi.products.getAll.key(),
        adminApi.vendors.getOptionsForForm.key(),
      ]}
      searchableColumnIds={["name"]}
      columns={() => [
        {
          accessorKey: "id",
          header: "ID",
          cell: ({ row }) => <span className="font-medium">#{row.original.id}</span>,
        },
        { accessorKey: "name", header: "Name" },
        {
          accessorKey: "slogan",
          header: "Slogan",
          cell: ({ row }) => <span className="block max-w-xs truncate">{row.original.slogan}</span>,
        },
        {
          id: "tags",
          accessorFn: (row) => row.tags.join(", "),
          header: "Tags",
          cell: ({ row }) => (
            <span className="block max-w-xs truncate">{row.original.tags.join(", ")}</span>
          ),
        },
        ...storefrontTableColumns<VendorRow>(),
      ]}
      extraRowActions={(vendor) => (
        <ButtonLink
          to="/admin/products"
          search={{ vendorId: vendor.id }}
          variant="ghost"
          size="icon"
          onClick={(event) => event.stopPropagation()}
          aria-label={`View products of vendor #${vendor.id}`}
          title="View products"
        >
          <ArrowRightIcon />
        </ButtonLink>
      )}
    />
  );
}
