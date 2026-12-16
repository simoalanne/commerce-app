import { Link } from "@tanstack/react-router";
import { EllipsisVerticalIcon } from "lucide-react";

import { Button } from "@/components/shadcn/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/shadcn/dropdown-menu";

import type { OrderRow } from "./order-types.ts";
import type { RefundReceipt } from "./use-order-downloads.ts";

export function OrderRowActions({
  order,
  onRefund,
  onDownloadInvoice,
  onDownloadRefundReceipt,
}: {
  order: OrderRow;
  onRefund: (order: OrderRow) => void;
  onDownloadInvoice: (order: OrderRow) => void;
  onDownloadRefundReceipt: (order: OrderRow, receipt: RefundReceipt) => void;
}) {
  const canRefund = order.status === "PAID" || order.status === "SHIPPED";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Open actions for order #${order.id}`}
            onClick={(event) => event.stopPropagation()}
          />
        }
      >
        <EllipsisVerticalIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Order actions</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {order.customerId ? (
            <>
              <DropdownMenuItem
                render={
                  <Link
                    to="/admin/customers"
                    search={{ customerId: order.customerId, customerName: order.contact.name }}
                    onClick={(event) => event.stopPropagation()}
                  />
                }
              >
                View customer
              </DropdownMenuItem>
              <DropdownMenuSeparator />
            </>
          ) : null}
          <DropdownMenuItem
            onClick={(event) => {
              event.stopPropagation();
              onDownloadInvoice(order);
            }}
          >
            Download invoice
          </DropdownMenuItem>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger
              disabled={order.refundReceipts.length === 0}
              onClick={(event) => event.stopPropagation()}
            >
              Refund receipts
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="w-48">
              {order.refundReceipts.map((receipt) => (
                <DropdownMenuItem
                  key={receipt.refundId}
                  onClick={(event) => {
                    event.stopPropagation();
                    onDownloadRefundReceipt(order, receipt);
                  }}
                >
                  {receipt.number}
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuItem
            disabled={!canRefund}
            onClick={(event) => {
              event.stopPropagation();
              onRefund(order);
            }}
          >
            Refund
          </DropdownMenuItem>
          {canRefund ? null : (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
                Available only for PAID or SHIPPED orders
              </DropdownMenuLabel>
            </>
          )}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
