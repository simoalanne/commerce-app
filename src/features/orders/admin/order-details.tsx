import { CopyButton } from "@/components/copy-button.tsx";
import type { EntityDialogContentProps } from "@/components/entity-page.tsx";
import { Badge } from "@/components/shadcn/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/shadcn/card";
import { Separator } from "@/components/shadcn/separator";
import { formatShippingAddressLines } from "@/features/checkout/shipping-address.ts";
import { RefundStatusBadge } from "@/features/refunds/admin/refund-status-badge.tsx";
import { useFormatMoney } from "@/features/settings/use-format-money.ts";

import { OrderItemsCard } from "./order-items-card.tsx";
import { type OrderDetail, orderStatusVariant } from "./order-types.ts";

const dateTimeFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
});

export function OrderDetails({ entityData: order }: EntityDialogContentProps<OrderDetail>) {
  const formatMoney = useFormatMoney();

  if (!order) return null;

  const { pricing } = order;
  const customerLabel = order.customerId ? `#${order.customerId}` : "Guest checkout";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 rounded-xl border bg-muted p-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-semibold break-all">Order #{order.id}</h3>
            <Badge variant={orderStatusVariant[order.status]}>{order.status}</Badge>
            <RefundStatusBadge refundSummary={order.refundSummary} />
          </div>
          <p className="text-sm text-muted-foreground">
            Placed {dateTimeFormatter.format(new Date(order.createdAt))}
          </p>
        </div>
        <div className="grid shrink-0 gap-3 text-sm sm:grid-cols-2 sm:text-right">
          <div>
            <div className="text-muted-foreground">Customer</div>
            <div className="font-medium break-all">{customerLabel}</div>
          </div>
          <div>
            <div className="text-muted-foreground">Total</div>
            <div className="font-medium">{formatMoney(pricing.chargedTotalCents)}</div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Customer</CardTitle>
            <CardDescription>Contact and account context</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            <DetailField label="Name" value={order.customer.name} />
            <DetailField label="Email" value={order.customer.email} />
            <div className="grid gap-3 sm:grid-cols-2">
              <DetailField label="Phone" value={order.customer.phone} />
              <DetailField label="Customer ID" value={customerLabel} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Shipping address</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            {formatShippingAddressLines(order.shippingAddress).map((line) => (
              <div key={line} className="break-words">
                {line}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <OrderItemsCard items={order.items} />

      <Card>
        <CardHeader>
          <CardTitle>Pricing</CardTitle>
          <CardDescription>Quick financial summary</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 text-sm">
          <PricingRow label="Items subtotal" value={formatMoney(pricing.itemsSubtotalCents)} />
          {pricing.itemsDiscountCents !== null ? (
            <>
              <PricingRow
                label="Item discount"
                value={`-${formatMoney(pricing.itemsDiscountCents)}`}
              />
              <PricingRow
                label="Discounted items subtotal"
                value={formatMoney(
                  pricing.discountedItemsSubtotalCents ?? pricing.itemsSubtotalCents,
                )}
              />
            </>
          ) : null}
          <Separator />
          <PricingRow label="Total" value={formatMoney(pricing.chargedTotalCents)} emphasis />
          <PricingRow
            label={`Includes VAT ${pricing.vatRate}%`}
            value={formatMoney(pricing.includedVatCents)}
          />
          {pricing.refundedCents ? (
            <>
              <Separator />
              <PricingRow
                label="Total refunded"
                value={`-${formatMoney(pricing.refundedCents)}`}
                emphasis
              />
            </>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <div className="text-xs tracking-wide text-muted-foreground uppercase">{label}</div>
      <div className="flex min-w-0 items-center gap-1">
        <span className="min-w-0 flex-1 break-all sm:break-words">{value}</span>
        <CopyButton value={value} label={label} />
      </div>
    </div>
  );
}

function PricingRow({
  label,
  value,
  emphasis = false,
}: {
  label: string;
  value: string;
  emphasis?: boolean;
}) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-3">
      <span className={emphasis ? "font-semibold text-foreground" : "text-muted-foreground"}>
        {label}
      </span>
      <span className={emphasis ? "font-semibold text-foreground" : "font-medium"}>{value}</span>
    </div>
  );
}
