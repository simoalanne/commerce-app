import { EntityPage } from "@/components/entity-page.tsx";
import { adminApi } from "@/lib/admin-api.ts";

import { CategoryForm } from "./category-form.tsx";

export function CategoriesPage() {
  return (
    <EntityPage
      list={adminApi.categories.getAll.queryOptions({ select: (response) => response.body })}
      detail={(id) =>
        adminApi.categories.getById.queryOptions({
          request: { params: { id } },
          select: (response) => response.body,
        })
      }
      remove={adminApi.categories.delete.mutationOptions()}
      DialogContent={CategoryForm}
      labels={{ singular: "Category", plural: "Categories" }}
      getEntityName={(category) => category.name}
      searchableColumnIds={["name"]}
      initialSorting={[{ id: "name", desc: false }]}
      invalidateOnChange={[
        adminApi.categories.getOptionsForForm.key(),
        adminApi.categories.getProductMarkupDefaults.key(),
      ]}
      columns={() => [
        {
          accessorKey: "id",
          header: "ID",
          cell: ({ row }) => <span className="font-medium">#{row.original.id}</span>,
        },
        { accessorKey: "name", header: "Name" },
        {
          accessorKey: "markupPercent",
          header: "Product markup",
          cell: ({ row }) =>
            row.original.markupPercent == null ? "Not set" : `${row.original.markupPercent}%`,
        },
      ]}
    />
  );
}
