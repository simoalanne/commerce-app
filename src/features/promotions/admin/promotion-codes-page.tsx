import { EntityPage } from "@/components/entity-page.tsx";
import { Badge } from "@/components/shadcn/badge";
import { useSettings } from "@/features/settings/use-settings.ts";
import { adminApi } from "@/lib/admin-api.ts";
import { formatMoney } from "@/lib/money.ts";

import { PromotionCodeForm } from "./promotion-code-form.tsx";

const dateFormatter = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });

const formatDate = (value: string | null) =>
  value == null ? "-" : dateFormatter.format(new Date(value));

export function PromotionCodesPage() {
  const { currency } = useSettings();

  return (
    <EntityPage
      list={adminApi.promotionCodes.getAll.queryOptions({ select: (response) => response.body })}
      detail={(id) =>
        adminApi.promotionCodes.getById.queryOptions({
          request: { params: { id } },
          select: (response) => response.body,
        })
      }
      remove={adminApi.promotionCodes.delete.mutationOptions()}
      DialogContent={PromotionCodeForm}
      labels={{ singular: "Promotion code", plural: "Promotion codes" }}
      getEntityName={(promotionCode) => promotionCode.code}
      searchableColumnIds={["code"]}
      initialSorting={[{ id: "id", desc: true }]}
      invalidateOnChange={[adminApi.promotionCodes.getOptionsForForm.key()]}
      columns={() => [
        {
          accessorKey: "id",
          header: "ID",
          cell: ({ row }) => <span className="font-medium">#{row.original.id}</span>,
        },
        { accessorKey: "code", header: "Code" },
        {
          accessorKey: "isActive",
          header: "Status",
          cell: ({ row }) => (
            <Badge variant={row.original.isActive ? "default" : "secondary"}>
              {row.original.isActive ? "Active" : "Inactive"}
            </Badge>
          ),
        },
        {
          id: "discount",
          header: "Discount",
          accessorFn: (row) => `${row.discountType}:${row.discountValue}`,
          cell: ({ row }) =>
            row.original.discountType === "PERCENT"
              ? `${row.original.discountValue}%`
              : formatMoney(row.original.discountValue, currency),
        },
        {
          accessorKey: "minimumItemsValueCents",
          header: "Minimum",
          cell: ({ row }) =>
            row.original.minimumItemsValueCents == null
              ? "-"
              : formatMoney(row.original.minimumItemsValueCents, currency),
        },
        {
          accessorKey: "usageLimit",
          header: "Usage",
          cell: ({ row }) =>
            `${row.original.timesUsed} / ${row.original.usageLimit ?? "unlimited"}`,
        },
        {
          accessorKey: "validFrom",
          header: "Starts",
          cell: ({ row }) => formatDate(row.original.validFrom),
        },
        {
          accessorKey: "validUntil",
          header: "Ends",
          cell: ({ row }) => formatDate(row.original.validUntil),
        },
      ]}
    />
  );
}
