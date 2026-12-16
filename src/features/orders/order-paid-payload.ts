import { FIRST_LINKED_IMAGE_SELECT, getFirstLinkedImageUrl } from "@/features/catalog/image-url.ts";
import type { ShippingAddress } from "@/features/checkout/shipping-address.ts";
import type { AppDeps } from "@/server/context.ts";
import { localize } from "@/server/localized-fields.ts";
import { orderPageUrl } from "@/server/payments/return-urls.ts";

type OrderPaidPayload = {
  orderId: number;
  placedAt: string;
  locale: string;
  recipientEmail: string;
  recipientPhone?: string | null;
  recipientName: string;
  recipientFirstName: string;
  shippingAddress: ShippingAddress;
  items: {
    sku: string;
    name: string;
    vendorName: string | null;
    imageUrl: string | null;
    quantity: number;
    unitPriceCents: number;
    lineTotalCents: number;
  }[];
  subtotalCents: number;
  totalCents: number;
  vatRate: number;
  includedVatCents: number;
  viewOrderUrl: string;
  isGuestOrder: boolean;
};

export const buildOrderPaidPayload = async (
  { db, storage, env }: Pick<AppDeps, "db" | "storage" | "env">,
  orderId: number,
): Promise<OrderPaidPayload> => {
  const order = await db.query.order.findFirst({
    where: { id: orderId },
    columns: {
      id: true,
      status: true,
      itemsSubtotalCents: true,
      itemsDiscountCents: true,
      chargedTotalCents: true,
      vatRate: true,
      includedVatCents: true,
      customerId: true,
      preferredLocale: true,
      createdAt: true,
      orderDetails: true,
    },
    with: {
      orderItems: {
        orderBy: { id: "asc" },
        with: {
          product: {
            columns: {
              name: true,
            },
            with: { images: FIRST_LINKED_IMAGE_SELECT },
          },
        },
      },
    },
  });
  if (!order) throw new Error(`Order ${orderId} not found`);

  const orderDetails = order.orderDetails;
  const locale = order.preferredLocale;

  const isGuestOrder = order.customerId === null;
  const recipientName = orderDetails.customer.name;
  const recipientPhone = orderDetails.customer.phone ?? null;

  return {
    orderId: order.id,
    placedAt: order.createdAt,
    locale,
    recipientEmail: orderDetails.customer.email,
    recipientPhone,
    recipientName,
    recipientFirstName: recipientName.split(/\s+/)[0] ?? recipientName,
    shippingAddress: orderDetails.shippingAddress,
    items: order.orderItems.map((item) => {
      return {
        sku: item.sku,
        name: (item.product && localize(item.product.name, locale)) ?? item.name,
        vendorName: item.vendorName,
        imageUrl: getFirstLinkedImageUrl(storage, item.product?.images),
        quantity: item.quantity,
        unitPriceCents: item.unitSalesPriceCents,
        lineTotalCents: item.unitSalesPriceCents * item.quantity,
      };
    }),
    subtotalCents: order.itemsSubtotalCents - order.itemsDiscountCents,
    totalCents: order.chargedTotalCents,
    vatRate: order.vatRate,
    includedVatCents: order.includedVatCents,
    viewOrderUrl: orderPageUrl(env.PUBLIC_URL, order.id),
    isGuestOrder,
  };
};
