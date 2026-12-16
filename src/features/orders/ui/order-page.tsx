import { useSuspenseQuery } from "@tanstack/react-query";
import { FileTextIcon } from "lucide-react";
import { useEffect } from "react";
import { useTranslations } from "use-intl";

import { ButtonLink } from "@/components/button-link.tsx";
import { Badge } from "@/components/shadcn/badge";
import { buttonVariants } from "@/components/shadcn/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/shadcn/card";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/shadcn/item";
import { Spinner } from "@/components/shadcn/spinner";
import { writeCart } from "@/features/cart/use-cart.ts";
import { PriceRow } from "@/features/checkout/ui/price-row.tsx";
import {
  forgetStartedPayment,
  readStartedPayment,
} from "@/features/checkout/ui/started-payment.ts";
import { useSettings } from "@/features/settings/use-settings.ts";
import { formatMoney } from "@/lib/money.ts";
import { type Order, storeApi } from "@/lib/store-api.ts";
import { cn } from "@/lib/utils.ts";

const PENDING_POLL_MS = 2000;

export function OrderPage({ orderId }: { orderId: number }) {
  const t = useTranslations("order");
  const { data: order } = useSuspenseQuery(
    storeApi.orders.getById.queryOptions({
      request: { params: { orderId } },
      select: (response) => response.body,
      // A late payment can still settle an expired order, but that is rare
      // enough to leave to a reload.
      refetchInterval: (query) =>
        query.state.data?.body.status === "PENDING" ? PENDING_POLL_MS : false,
    }),
  );
  const isPaid = order.status === "PAID" || order.status === "SHIPPED";

  // The cart that was just paid for is done. Opening an older order is not a
  // reason to empty a new one.
  useEffect(() => {
    if (!isPaid || readStartedPayment()?.orderId !== orderId) return;
    writeCart({});
    forgetStartedPayment();
  }, [isPaid, orderId]);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <StatusCard order={order} />
      <Card>
        <CardHeader>
          <CardTitle>{t("items")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <OrderItems items={order.items} />
          <OrderPrices pricing={order.pricing} />
        </CardContent>
      </Card>
      <div className="grid gap-6 sm:grid-cols-2">
        <DeliveryCard order={order} />
        {isPaid ? <DocumentsCard order={order} /> : null}
      </div>
      <ButtonLink variant="outline" className="w-fit self-center" to="/products">
        {t("continueShopping")}
      </ButtonLink>
    </div>
  );
}

function StatusCard({ order }: { order: Order }) {
  const t = useTranslations("order");
  const { demoMode } = useSettings();
  const { email } = order.customer;
  const texts = {
    PENDING: { title: t("pendingTitle"), description: t("pendingDescription") },
    PAID: {
      title: t("paidTitle"),
      description: demoMode ? t("paidDemoDescription", { email }) : t("paidDescription", { email }),
    },
    SHIPPED: { title: t("shippedTitle"), description: t("shippedDescription") },
    EXPIRED: { title: t("expiredTitle"), description: t("expiredDescription") },
  }[order.status];

  return (
    <Card>
      <CardHeader>
        <CardDescription className="flex items-center gap-2">
          {t("title", { id: order.id })}
          <Badge variant={order.status === "EXPIRED" ? "secondary" : "default"}>
            {order.status === "PENDING" ? <Spinner data-icon="inline-start" /> : null}
            {t(`status.${order.status}`)}
          </Badge>
        </CardDescription>
        <CardTitle className="text-2xl" aria-live="polite">
          <h1>{texts.title}</h1>
        </CardTitle>
        <CardDescription>{texts.description}</CardDescription>
      </CardHeader>
    </Card>
  );
}

function OrderItems({ items }: { items: Order["items"] }) {
  const t = useTranslations("order");
  const { currency } = useSettings();

  return (
    <ItemGroup>
      {items.map((item) => (
        <Item key={item.sku} size="sm" role="listitem" className="px-0 py-0">
          {item.imageUrl ? (
            <ItemMedia variant="image" className="size-12">
              <img src={item.imageUrl} alt="" />
            </ItemMedia>
          ) : null}
          <ItemContent>
            <ItemTitle>{item.name}</ItemTitle>
            <ItemDescription>
              {t("quantity", { quantity: item.quantity })}
              {item.refundedQuantity > 0
                ? `, ${t("refundedQuantity", { quantity: item.refundedQuantity })}`
                : null}
            </ItemDescription>
          </ItemContent>
          <span className="tabular-nums">
            {formatMoney(item.unitPriceCents * item.quantity, currency)}
          </span>
        </Item>
      ))}
    </ItemGroup>
  );
}

function OrderPrices({ pricing }: { pricing: Order["pricing"] }) {
  const t = useTranslations("order");
  const { currency } = useSettings();
  const money = (cents: number) => formatMoney(cents, currency);

  return (
    <dl className="flex flex-col gap-1.5 text-sm">
      <PriceRow label={t("subtotal")} value={money(pricing.itemsSubtotalCents)} />
      {pricing.itemsDiscountCents ? (
        <PriceRow label={t("discount")} value={money(-pricing.itemsDiscountCents)} />
      ) : null}
      <PriceRow label={t("total")} value={money(pricing.chargedTotalCents)} isTotal />
      {pricing.refundedCents ? (
        <PriceRow label={t("refunded")} value={money(-pricing.refundedCents)} />
      ) : null}
      <PriceRow
        label={t("includedVat", { rate: pricing.vatRate })}
        value={money(pricing.includedVatCents)}
        isNote
      />
    </dl>
  );
}

function DeliveryCard({ order: { customer, shippingAddress } }: { order: Order }) {
  const t = useTranslations("order");

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("delivery")}</CardTitle>
      </CardHeader>
      <CardContent>
        <address className="text-sm text-muted-foreground not-italic">
          <p>{customer.name}</p>
          <p>{shippingAddress.line1}</p>
          {shippingAddress.line2 ? <p>{shippingAddress.line2}</p> : null}
          <p>
            {shippingAddress.postalCode} {shippingAddress.city}
          </p>
          <p>{customer.phone}</p>
        </address>
      </CardContent>
    </Card>
  );
}

// Plain links: the browser downloads the files with the order's cookie.
function DocumentsCard({ order }: { order: Order }) {
  const t = useTranslations("order");
  const documents = [
    { href: `/api/store/orders/${order.id}/invoice`, label: t("receipt") },
    ...order.refundReceipts.map(({ refundId, number }) => ({
      href: `/api/store/orders/${order.id}/refunds/${refundId}/receipt`,
      label: t("refundReceipt", { number }),
    })),
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("documents")}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-start gap-2">
        {documents.map(({ href, label }) => (
          <a
            key={href}
            href={href}
            download
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            <FileTextIcon data-icon="inline-start" />
            {label}
          </a>
        ))}
      </CardContent>
    </Card>
  );
}
