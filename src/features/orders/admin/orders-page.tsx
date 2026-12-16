import { getRouteApi, Link } from "@tanstack/react-router";
import { useState } from "react";

import { EntityPage } from "@/components/entity-page.tsx";
import { Badge } from "@/components/shadcn/badge";
import { formatShippingAddressLines } from "@/features/checkout/shipping-address.ts";
import { CustomerFilter } from "@/features/customers/admin/customer-filter.tsx";
import { RefundOrderDialog } from "@/features/refunds/admin/refund-order-dialog.tsx";
import { RefundStatusBadge } from "@/features/refunds/admin/refund-status-badge.tsx";
import { useFormatMoney } from "@/features/settings/use-format-money.ts";
import { adminApi } from "@/lib/admin-api.ts";

import { OrderDetails } from "./order-details.tsx";
import { OrderRowActions } from "./order-row-actions.tsx";
import { type OrderRow, orderStatusVariant } from "./order-types.ts";
import { useOrderDownloads } from "./use-order-downloads.ts";

const route = getRouteApi("/admin/_app/orders");

// A refund settles in a background job, so the page follows it until then.
const POLL_MS = 2000;

export function OrdersPage() {
  const { customerId, customerName } = route.useSearch();
  const formatMoney = useFormatMoney();
  const { downloadInvoice, downloadRefundReceipt } = useOrderDownloads();
  const [refundOrder, setRefundOrder] = useState<OrderRow | null>(null);

  return (
    <>
      <EntityPage
        list={adminApi.orders.getAll.queryOptions({
          select: (response) => response.body,
          refetchInterval: (query) =>
            query.state.data?.body.some((order) => order.refundSummary.pendingCount > 0)
              ? POLL_MS
              : false,
        })}
        detail={(id) =>
          adminApi.orders.getById.queryOptions({
            request: { params: { id } },
            select: (response) => response.body,
            refetchInterval: (query) =>
              query.state.data?.body.refundSummary.pendingCount ? POLL_MS : false,
          })
        }
        labels={{ singular: "Order", plural: "Orders" }}
        DialogContent={OrderDetails}
        getEntityName={(order) => `Order #${order.id}`}
        actions={{ create: false, edit: false, delete: false }}
        rowClickOpensDialog
        rowDialogTitle="Order details"
        dialogContentClassName="sm:max-w-5xl"
        searchableColumnIds={["shippingAddress", "contact", "id"]}
        initialSorting={[{ id: "id", desc: true }]}
        transformData={(orders) =>
          customerId ? orders.filter((order) => order.customerId === customerId) : orders
        }
        renderToolbar={() =>
          customerId ? (
            <CustomerFilter
              customerId={customerId}
              customerName={customerName}
              to="/admin/orders"
            />
          ) : null
        }
        extraRowActions={(order) => (
          <OrderRowActions
            order={order}
            onRefund={setRefundOrder}
            onDownloadInvoice={(selected) => void downloadInvoice(selected.id)}
            onDownloadRefundReceipt={(selected, receipt) =>
              void downloadRefundReceipt(selected.id, receipt)
            }
          />
        )}
        columns={() => [
          {
            accessorKey: "id",
            header: "Order",
            cell: ({ row }) => <span className="font-medium">#{row.original.id}</span>,
          },
          {
            id: "shippingAddress",
            accessorFn: (row) => formatShippingAddressLines(row.shippingAddress).join(", "),
            header: "Shipping address",
            cell: ({ getValue }) => (
              <span className="block max-w-xs truncate">{getValue<string>()}</span>
            ),
          },
          {
            id: "contact",
            accessorFn: (row) =>
              [row.contact.name, row.contact.email, row.contact.phone].filter(Boolean).join(" "),
            header: "Contact",
            cell: ({ row }) => {
              const { contact, customerId: rowCustomerId } = row.original;
              return (
                <div className="flex flex-col">
                  {rowCustomerId ? (
                    <Link
                      to="/admin/customers"
                      search={{ customerId: rowCustomerId, customerName: contact.name }}
                      className="w-fit font-medium underline-offset-4 hover:underline"
                      onClick={(event) => event.stopPropagation()}
                    >
                      {contact.name}
                    </Link>
                  ) : (
                    <span>{contact.name}</span>
                  )}
                  <span className="text-xs text-muted-foreground">{contact.email}</span>
                  <span className="text-xs text-muted-foreground">{contact.phone}</span>
                </div>
              );
            },
          },
          {
            accessorKey: "totalCents",
            header: "Total",
            cell: ({ row }) => formatMoney(row.original.totalCents),
          },
          {
            accessorKey: "status",
            header: "Status",
            cell: ({ row }) => (
              <Badge variant={orderStatusVariant[row.original.status]}>{row.original.status}</Badge>
            ),
          },
          {
            id: "refundStatus",
            accessorFn: (row) => row.refundSummary.status,
            header: "Refund",
            cell: ({ row }) =>
              row.original.refundSummary.status === "NONE" ? (
                <span className="text-xs text-muted-foreground">-</span>
              ) : (
                <RefundStatusBadge refundSummary={row.original.refundSummary} />
              ),
          },
        ]}
      />
      <RefundOrderDialog
        order={refundOrder}
        onOpenChange={(open) => {
          if (!open) setRefundOrder(null);
        }}
      />
    </>
  );
}
