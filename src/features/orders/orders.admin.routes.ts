import { RouteError } from "@better-rest/server";
import { eq } from "drizzle-orm";
import * as z from "zod";

import { generateOrderInvoicePdf } from "@/features/orders/invoice-pdf.ts";
import {
  buildOrderPricing,
  findRelevantOrderById,
  findRelevantOrders,
} from "@/features/orders/relevant-orders.ts";
import { generateRefundReceiptPdf } from "@/features/refunds/refund-receipt-pdf.ts";
import {
  buildOrderRefundability,
  buildOrderRefundSummary,
} from "@/features/refunds/refundability.ts";
import { adminRoute, adminTxRoute } from "@/server/base.ts";
import { orderTable, refundItemTable, refundTable } from "@/server/db/schema.ts";
import { fileDownload } from "@/server/file-response.ts";

const idParams = z.object({ id: z.coerce.number<number>().int().positive() });

const OrderItemRefundSchema = z.object({
  orderItemId: z.number().int().positive(),
  quantity: z.number().int().nonnegative(),
  restockQuantity: z.number().int().nonnegative().nullish(),
  amountCents: z.number().int().positive(),
});

export const ordersRoutes = {
  getAll: adminRoute
    .get("/orders")
    .query(
      z.object({
        customerId: z.coerce.number<number>().int().positive().optional(),
      }),
    )
    .handler(async ({ query, context }) => {
      const orders = await findRelevantOrders(context.db, {
        customerId: query.customerId,
      });

      return orders.map((order) => {
        const orderDetails = order.orderDetails;

        return {
          id: order.id,
          totalCents: order.chargedTotalCents,
          status: order.status,
          createdAt: order.createdAt,
          customerId: order.customerId,
          contact: {
            name: orderDetails.customer.name,
            email: orderDetails.customer.email,
            phone: orderDetails.customer.phone,
          },
          shippingAddress: orderDetails.shippingAddress,
          refundSummary: buildOrderRefundSummary(order),
          refundReceipts: order.refundReceipts,
        };
      });
    }),

  getById: adminRoute
    .get("/orders/:id")
    .params(idParams)
    .handler(async ({ params, context }) => {
      const order = await findRelevantOrderById(context.db, {
        orderId: params.id,
      });

      const orderDetails = order.orderDetails;
      const refundability = buildOrderRefundability(order);
      const refundSummary = buildOrderRefundSummary(order);
      const refundableItemById = new Map(
        refundability.items.map((item) => [item.orderItemId, item]),
      );

      const strippedOrder = {
        id: order.id,
        status: order.status,
        createdAt: order.createdAt,
        customerId: order.customerId,
        preferredLocale: order.preferredLocale,
      };
      const pricing = buildOrderPricing(order);

      return {
        ...strippedOrder,
        customer: {
          name: orderDetails.customer.name,
          email: orderDetails.customer.email,
          phone: orderDetails.customer.phone,
        },
        shippingAddress: orderDetails.shippingAddress,
        items: order.orderItems.map((item) => ({
          id: item.id,
          sku: item.sku,
          quantity: item.quantity,
          uncommittedQuantity: item.uncommittedQuantity,
          refundedQuantity: refundableItemById.get(item.id)?.refundedQuantity ?? 0,
          unitPriceCents: item.unitSalesPriceCents,
          productId: item.productId,
          productName: item.name,
          productImageUrl: item.product?.images[0]?.image.storageKey
            ? context.storage.getPublicUrl(item.product.images[0].image.storageKey)
            : undefined,
          vendorId: item.vendorId,
          vendorName: item.vendorName,
        })),
        pricing,
        refundSummary,
        refundReceipts: order.refundReceipts,
        refundability,
      };
    }),

  downloadInvoice: adminRoute
    .get("/orders/:id/invoice")
    .params(idParams)
    .handler(async ({ params, context, respond }) => {
      return respond(
        ...fileDownload(
          await generateOrderInvoicePdf(context.db, {
            orderId: params.id,
            locale: context.locale,
          }),
        ),
      );
    }),

  downloadRefundReceipt: adminRoute
    .get("/orders/:id/refunds/:refundId/receipt")
    .params(
      z.object({
        id: z.coerce.number<number>().int().positive(),
        refundId: z.coerce.number<number>().int().positive(),
      }),
    )
    .handler(async ({ params, context, respond }) => {
      return respond(
        ...fileDownload(
          await generateRefundReceiptPdf(context.db, {
            orderId: params.id,
            refundId: params.refundId,
            locale: context.locale,
          }),
        ),
      );
    }),

  refund: adminTxRoute
    .post("/orders/:id/refund")
    .params(idParams)
    .body(
      z.object({
        reason: z.string().trim().min(1).max(500),
        internalNotes: z.string().trim().min(1).max(1000).optional(),
        items: z.array(OrderItemRefundSchema),
      }),
    )
    .handler(async ({ params, body, context }) => {
      const { reason, internalNotes, items } = body;
      const id = params.id;

      // Locked, so that two refunds at once cannot both see the full amount left.
      await context.db
        .select({ id: orderTable.id })
        .from(orderTable)
        .where(eq(orderTable.id, id))
        .for("update");
      const order = await findRelevantOrderById(context.db, {
        orderId: id,
      });
      const refundability = buildOrderRefundability(order);

      if (!refundability.canCreateRefund) {
        throw new RouteError("BAD_REQUEST", {
          status: 400,
          message: refundability.blockedReason ?? "ORDER_NOT_REFUNDABLE",
        });
      }

      const refundableItemById = new Map(
        refundability.items.map((item) => [item.orderItemId, item]),
      );
      const seenOrderItemIds = new Set<number>();

      for (const item of items) {
        if (seenOrderItemIds.has(item.orderItemId)) {
          throw new RouteError("BAD_REQUEST", {
            status: 400,
            message: "DUPLICATE_REFUND_ITEM",
          });
        }
        seenOrderItemIds.add(item.orderItemId);

        const refundableItem = refundableItemById.get(item.orderItemId);
        if (!refundableItem) {
          throw new RouteError("BAD_REQUEST", {
            status: 400,
            message: "INVALID_REFUND_TARGET",
          });
        }
        if (item.quantity > refundableItem.refundableQuantity) {
          throw new RouteError("BAD_REQUEST", {
            status: 400,
            message: "INVALID_REFUND_QUANTITY",
          });
        }
        if (item.amountCents > refundableItem.refundableAmountCents) {
          throw new RouteError("BAD_REQUEST", {
            status: 400,
            message: "INVALID_REFUND_AMOUNT",
          });
        }
        if (
          item.restockQuantity != null &&
          item.restockQuantity > refundableItem.refundableQuantity
        ) {
          throw new RouteError("BAD_REQUEST", {
            status: 400,
            message: "INVALID_RESTOCK_QUANTITY",
          });
        }
      }

      const totalAmountCents = items.reduce((total, item) => total + item.amountCents, 0);

      if (totalAmountCents <= 0) {
        throw new RouteError("BAD_REQUEST", {
          status: 400,
          message: "NOTHING_TO_REFUND",
        });
      }

      const [refund] = await context.db
        .insert(refundTable)
        .values({
          orderId: id,
          status: "PENDING",
          totalAmountCents,
          reason,
          internalNotes,
        })
        .returning({ id: refundTable.id });
      await context.db.insert(refundItemTable).values(
        items.map((item) => ({
          refundId: refund.id,
          orderItemId: item.orderItemId,
          quantity: item.quantity,
          restockQuantity: item.restockQuantity,
          amountCents: item.amountCents,
        })),
      );

      await context.enqueueJob({
        type: "processRefund",
        payload: { refundId: refund.id },
        options: { retryLimit: 0 },
      });

      const result = {
        refundId: refund.id,
        status: "PENDING" as const,
      };

      return result;
    }),
};
