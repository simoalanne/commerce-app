import { render } from "@react-email/components";

import {
  formatShippingAddressLines,
  type ShippingAddress,
} from "@/features/checkout/shipping-address.ts";
import type { StoreSettings } from "@/features/settings/settings.ts";
import { formatMoney } from "@/lib/money.ts";
import {
  AddressBlock,
  EmailLayout,
  EmailSection,
  FieldTable,
  ItemRows,
  MailLink,
  TotalsTable,
} from "@/server/email/components.tsx";
import { formatLine, getInitials } from "@/server/email/helpers.ts";

type NewOrderNotificationEmailPayload = {
  orderId: number;
  placedAt: string;
  customer: {
    name: string;
    email: string;
    phone: string | null;
  };
  shippingAddress: ShippingAddress;
  items: {
    name: string;
    vendorName: string | null;
    imageUrl: string | null;
    quantity: number;
    unitPriceCents: number;
    lineTotalCents: number;
  }[];
  subtotalCents: number;
  totalCents: number;
  adminOrdersUrl: string;
};

type NewOrderNotificationEmailContent = {
  subject: string;
  html: string;
  text: string;
};

const copy = {
  subject: "New order #{orderId}",
  preview: "A new paid order is ready for processing",
  intro: "A new paid order is ready for processing.",
  orderTitle: "Order",
  orderNumber: "Order number",
  placedAt: "Placed at",
  customerTitle: "Customer",
  name: "Name",
  email: "Email",
  phone: "Phone",
  deliveryTitle: "Delivery",
  deliveryAddress: "Delivery address",
  itemsTitle: "Ordered items",
  lineItem: "Qty {quantity} • {unitPrice} each",
  subtotal: "Subtotal",
  total: "Total",
  openAdmin: "Open admin",
  productImageAlt: "Product image for {name}",
} as const;

const dateTimeFormatter = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

export async function renderNewOrderNotificationEmail(
  payload: NewOrderNotificationEmailPayload,
  settings: StoreSettings,
): Promise<NewOrderNotificationEmailContent> {
  const { currency } = settings;
  const subject = formatLine(copy.subject, { orderId: payload.orderId });
  const placedAt = dateTimeFormatter.format(new Date(payload.placedAt));
  const addressLines = formatShippingAddressLines(payload.shippingAddress);
  const items = payload.items.map((item) => ({
    name: item.name,
    initials: getInitials(item.name),
    imageUrl: item.imageUrl,
    imageAlt: formatLine(copy.productImageAlt, { name: item.name }),
    lineItem: formatLine(copy.lineItem, {
      quantity: item.quantity,
      unitPrice: formatMoney(item.unitPriceCents, currency),
    }),
    vendor: item.vendorName,
    total: formatMoney(item.lineTotalCents, currency),
  }));

  const html = await render(
    <EmailLayout
      subject={subject}
      preview={copy.preview}
      eyebrow={settings.storeName}
      title={subject}
      intro={copy.intro}
      action={{ href: payload.adminOrdersUrl, label: copy.openAdmin }}
    >
      <EmailSection label={copy.orderTitle}>
        <FieldTable
          rows={[
            { label: copy.orderNumber, value: `#${payload.orderId}` },
            { label: copy.placedAt, value: placedAt },
          ]}
        />
      </EmailSection>
      <EmailSection label={copy.customerTitle}>
        <FieldTable
          rows={[
            { label: copy.name, value: payload.customer.name },
            { label: copy.email, value: <MailLink email={payload.customer.email} /> },
            ...(payload.customer.phone
              ? [{ label: copy.phone, value: payload.customer.phone }]
              : []),
          ]}
        />
      </EmailSection>
      <EmailSection label={copy.deliveryTitle}>
        <AddressBlock label={copy.deliveryAddress} lines={addressLines} />
      </EmailSection>
      <EmailSection label={copy.itemsTitle}>
        <ItemRows items={items} />
        <TotalsTable
          rows={[{ label: copy.subtotal, value: formatMoney(payload.subtotalCents, currency) }]}
          total={{ label: copy.total, value: formatMoney(payload.totalCents, currency) }}
        />
      </EmailSection>
    </EmailLayout>,
  );

  const itemLines = payload.items.flatMap((item) => {
    const lines = [
      `- ${item.name}`,
      `  ${formatLine(copy.lineItem, {
        quantity: item.quantity,
        unitPrice: formatMoney(item.unitPriceCents, currency),
      })}`,
      `  ${copy.total}: ${formatMoney(item.lineTotalCents, currency)}`,
    ];

    if (item.vendorName) {
      lines.push(`  ${item.vendorName}`);
    }

    return lines;
  });

  const text = [
    subject,
    "",
    copy.intro,
    "",
    `${copy.orderNumber}: #${payload.orderId}`,
    `${copy.placedAt}: ${placedAt}`,
    "",
    copy.customerTitle,
    `${copy.name}: ${payload.customer.name}`,
    `${copy.email}: ${payload.customer.email}`,
    ...(payload.customer.phone ? [`${copy.phone}: ${payload.customer.phone}`] : []),
    "",
    copy.deliveryTitle,
    copy.deliveryAddress,
    ...addressLines,
    "",
    copy.itemsTitle,
    ...itemLines,
    "",
    `${copy.subtotal}: ${formatMoney(payload.subtotalCents, currency)}`,
    `${copy.total}: ${formatMoney(payload.totalCents, currency)}`,
    "",
    copy.openAdmin,
    payload.adminOrdersUrl,
  ].join("\n");

  return { subject, html, text };
}
