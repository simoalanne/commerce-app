import * as z from "zod";

import { getFirstLinkedImageUrl } from "@/features/catalog/image-url.ts";
import { generateRefundReceiptPdf } from "@/features/refunds/refund-receipt-pdf.ts";
import { customerRoute, storeRoute } from "@/server/base.ts";
import { fileDownload } from "@/server/file-response.ts";
import { resolveLocalizedFields } from "@/server/localized-fields.ts";
import type { ObjectStorage } from "@/server/storage/storage.ts";

import { generateOrderInvoicePdf } from "./invoice-pdf.ts";
import { requireOrderAccess } from "./order-access.ts";
import {
  buildOrderPricing,
  findOrderById,
  findRelevantOrders,
  type OrderWithItems,
} from "./relevant-orders.ts";

const buildOrderItems = (storage: ObjectStorage, order: OrderWithItems) =>
  order.orderItems.map((item) => ({
    sku: item.sku,
    name: item.product?.name ?? { en: item.name },
    imageUrl: getFirstLinkedImageUrl(storage, item.product?.images),
    vendorName: item.vendorName,
    quantity: item.quantity,
    refundedQuantity: order.refundSummary.refundedQuantityByOrderItemId.get(item.id) ?? 0,
    unitPriceCents: item.unitSalesPriceCents,
  }));

// The buyer's browser or the signed-in owner; see requireOrderAccess.
const orderRoute = storeRoute.meta({ access: "OPTIONAL_CUSTOMER" });

const id = z.coerce.number<number>().int().positive();
const orderParams = z.object({ orderId: id });

export const ordersRoutes = {
  // Also pending and expired orders: the order page follows the payment.
  getById: orderRoute
    .get("/orders/:orderId")
    .params(orderParams)
    .handler(async ({ params, context }) => {
      await requireOrderAccess(context, params.orderId);
      const order = await findOrderById(context.db, params);

      return resolveLocalizedFields(
        {
          id: order.id,
          status: order.status,
          createdAt: order.createdAt,
          pricing: buildOrderPricing(order),
          items: buildOrderItems(context.storage, order),
          refundReceipts: order.refundReceipts,
          customer: order.orderDetails.customer,
          shippingAddress: order.orderDetails.shippingAddress,
          hasSubmittedReview: order.hasSubmittedReview,
        },
        context.locale,
      );
    }),

  downloadInvoice: orderRoute
    .get("/orders/:orderId/invoice")
    .params(orderParams)
    .handler(async ({ params, context, respond }) => {
      await requireOrderAccess(context, params.orderId);

      return respond(
        ...fileDownload(
          await generateOrderInvoicePdf(context.db, { ...params, locale: context.locale }),
        ),
      );
    }),

  downloadRefundReceipt: orderRoute
    .get("/orders/:orderId/refunds/:refundId/receipt")
    .params(z.object({ orderId: id, refundId: id }))
    .handler(async ({ params, context, respond }) => {
      await requireOrderAccess(context, params.orderId);

      return respond(
        ...fileDownload(
          await generateRefundReceiptPdf(context.db, { ...params, locale: context.locale }),
        ),
      );
    }),

  list: customerRoute.get("/orders").handler(async ({ context }) => {
    const orders = await findRelevantOrders(context.db, { customerId: context.customer.id });

    return resolveLocalizedFields(
      orders.map((order) => {
        const [itemPreview, ...remainingItems] = buildOrderItems(context.storage, order);

        return {
          id: order.id,
          status: order.status,
          totalCents: order.chargedTotalCents,
          createdAt: order.createdAt,
          itemPreview: itemPreview ?? null,
          remainingItemCount: remainingItems.length,
          hasSubmittedReview: order.hasSubmittedReview,
        };
      }),
      context.locale,
    );
  }),
};
