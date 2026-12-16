import { getRouteApi, Link } from "@tanstack/react-router";
import { ShoppingBagIcon } from "lucide-react";

import { EntityPage } from "@/components/entity-page.tsx";
import { buttonVariants } from "@/components/shadcn/button";
import { useFormatMoney } from "@/features/settings/use-format-money.ts";
import { adminApi } from "@/lib/admin-api.ts";

import { CustomerFilter } from "./customer-filter.tsx";

const route = getRouteApi("/admin/_app/customers/");

export function CustomersPage() {
  const { customerId, customerName } = route.useSearch();
  const formatMoney = useFormatMoney();

  return (
    <EntityPage
      list={adminApi.customers.getAll.queryOptions({ select: (response) => response.body })}
      labels={{ singular: "Customer", plural: "Customers" }}
      getEntityName={(customer) => customer.fullName}
      searchableColumnIds={["email", "fullName"]}
      transformData={(customers) =>
        customerId ? customers.filter((customer) => customer.id === customerId) : customers
      }
      renderToolbar={() =>
        customerId ? (
          <CustomerFilter
            customerId={customerId}
            customerName={customerName}
            to="/admin/customers"
          />
        ) : null
      }
      columns={() => [
        {
          accessorKey: "id",
          header: "ID",
          cell: ({ row }) => <span className="font-medium">#{row.original.id}</span>,
        },
        { accessorKey: "email", header: "Email" },
        { accessorKey: "fullName", header: "Name" },
        {
          accessorKey: "latestOrderCity",
          header: "Latest order city",
          cell: ({ row }) => row.original.latestOrderCity ?? "-",
        },
        { accessorKey: "orderCount", header: "Orders" },
        {
          accessorKey: "lifetimeValueCents",
          header: "Lifetime value",
          cell: ({ row }) => formatMoney(row.original.lifetimeValueCents),
        },
      ]}
      extraRowActions={(customer) => (
        <Link
          to="/admin/orders"
          search={{ customerId: customer.id, customerName: customer.fullName }}
          aria-label={`View orders for customer #${customer.id}`}
          title="View orders"
          className={buttonVariants({ variant: "ghost", size: "icon" })}
        >
          <ShoppingBagIcon />
        </Link>
      )}
    />
  );
}
