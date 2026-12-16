import type { Content, TableCell } from "pdfmake";
import pdfMake from "pdfmake";
// @ts-expect-error no types available, no point declaring for this usage
import robotoFonts from "pdfmake/fonts/Roboto.js";

import { formatShippingAddressLines } from "@/features/checkout/shipping-address.ts";
import type { RelevantOrder } from "@/features/orders/relevant-orders.ts";
import type { StoreSettings } from "@/features/settings/settings.ts";

pdfMake.addFonts(robotoFonts);
// Documents contain customers' text, so nothing in them may load other files.
const fontPaths = JSON.stringify(robotoFonts);
pdfMake.setUrlAccessPolicy(() => false);
pdfMake.setLocalAccessPolicy((path) => fontPaths.includes(JSON.stringify(path)));

export { pdfMake };

export type PdfDocumentDefinition = Parameters<typeof pdfMake.createPdf>[0];

// A text wordmark until the store has a logo.
export const storeWordmark = (settings: StoreSettings): Content => ({
  text: settings.storeName,
  bold: true,
  fontSize: 20,
  alignment: "right",
});

// Amounts are integer cents.
export const amountExcludingVat = (amountIncludingVatCents: number, vatRate: number) =>
  Math.round((amountIncludingVatCents * 100) / (100 + vatRate));

export const formatDateTime = (value: string) =>
  new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(value));

export const rightCell = (text: string): TableCell => ({
  text,
  alignment: "right",
});

export const headerCell = (text: string, alignment?: "right"): TableCell => ({
  text,
  style: "tableHeader",
  ...(alignment ? { alignment } : {}),
});

export const labelledLine = (label: string, value: string | null | undefined) =>
  value ? `${label}: ${value}` : undefined;

export const buildTextLines = (rows: Array<string | null | undefined>): Content[] =>
  rows
    .filter((row): row is string => Boolean(row))
    .map((text) => ({
      text,
      margin: [0, 0, 0, 2] as [number, number, number, number],
    }));

export const buildSellerCustomerSection = ({
  settings,
  order,
  labels,
}: {
  settings: StoreSettings;
  order: RelevantOrder;
  labels: {
    seller: string;
    customer: string;
    businessId: string;
    vatId: string;
  };
}): Content => {
  const seller = order.invoiceDetails.seller;

  return {
    columns: [
      {
        width: "*",
        stack: [
          { text: labels.seller, style: "sectionTitle" },
          ...buildTextLines([
            seller.name,
            labelledLine(labels.businessId, seller.businessId),
            labelledLine(labels.vatId, seller.vatId),
            seller.address,
            settings.contactEmail,
            settings.contactPhone,
          ]),
        ],
      },
      {
        width: "*",
        stack: [
          { text: labels.customer, style: "sectionTitle" },
          ...buildTextLines([
            order.orderDetails.customer.name,
            order.orderDetails.customer.email,
            order.orderDetails.customer.phone,
            ...formatShippingAddressLines(order.orderDetails.shippingAddress),
          ]),
        ],
      },
    ],
    columnGap: 30,
    margin: [0, 0, 0, 18],
  };
};
