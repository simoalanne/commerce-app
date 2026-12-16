import { eq } from "drizzle-orm";
import * as z from "zod";

import { isValidPhoneNumber } from "@/features/checkout/address-validation.ts";
import { calculateOrderPricing } from "@/features/checkout/order-pricing.ts";
import { ShippingAddressSchema } from "@/features/checkout/shipping-address.ts";
import { grantOrderAccess } from "@/features/orders/order-access.ts";
import {
  isPromoCodeError,
  PromoCodeExpired,
  PromoCodeInactive,
  PromoCodeMinimumItemsValueNotMet,
  PromoCodeNotFound,
  PromoCodeNotStarted,
  PromoCodeUsageLimitReached,
} from "@/features/promotions/promo-code-errors.ts";
import { getValidatedPromoCode } from "@/features/promotions/validate-promo-code.ts";
import { getInvoiceDetails, getSettings } from "@/features/settings/settings.ts";
import { storeRoute } from "@/server/base.ts";
import { orderItemTable, orderTable } from "@/server/db/schema.ts";
import type { PaymentProviderName } from "@/server/payments/provider.ts";
import { MINUTE_MS } from "@/server/rate-limit.ts";

import { CheckoutCartSchema } from "./cart-schema.ts";
import {
  buildOrderItemsFromProducts,
  calculateOrderTotal,
  fetchPurchasableProducts,
  validateCartPurchaseLimits,
  validateCartUnitPrices,
} from "./cart-validation.ts";
import {
  InsufficientStock,
  InvalidPromoCode,
  PaymentProviderUnavailable,
  PriceMismatch,
  ProductsNotPurchasable,
  PurchaseLimitExceeded,
} from "./checkout-errors.ts";
import { enqueueSearchIndexUpdate, releaseReservedStock, reserveStockOrThrow } from "./stock.ts";

const promoCode = z.string().trim().toUpperCase().min(1).max(1024);

const CreatePaymentSchema = z.object({
  provider: z.enum(["PAYTRAIL", "TEST", "STRIPE"]),
  cart: CheckoutCartSchema,
  shippingAddress: ShippingAddressSchema,
  recipient: z.object({
    email: z.email(),
    phone: z.string().trim().min(1).max(32).refine(isValidPhoneNumber, {
      message: "phone must be a valid phone number",
    }),
    firstName: z.string().trim().min(1).max(255),
    lastName: z.string().trim().min(1).max(255),
  }),
  promoCode: promoCode.optional(),
});

export const checkoutRoutes = {
  // A plain route on purpose: the provider call must not run inside a
  // transaction, so the order is written and compensated in explicit ones.
  createPayment: storeRoute
    .meta({
      access: "OPTIONAL_CUSTOMER",
      rateLimit: { name: "checkoutPayment", windowMs: 10 * MINUTE_MS, max: 25 },
    })
    .post("/checkout/payment")
    .body(CreatePaymentSchema)
    .error(InsufficientStock)
    .error(PurchaseLimitExceeded)
    .error(ProductsNotPurchasable)
    .error(PriceMismatch)
    .error(InvalidPromoCode)
    .error(PaymentProviderUnavailable)
    .handler(async ({ body, context, respond }) => {
      const { db, jobQueue, viewer, locale } = context;
      const { cart, recipient, provider } = body;
      const paymentProvider = context.payments[provider];
      if (!paymentProvider) throw new PaymentProviderUnavailable();

      const settings = await getSettings(db);
      const products = await fetchPurchasableProducts(db, Object.keys(cart));
      validateCartPurchaseLimits(products, cart);
      validateCartUnitPrices(products, cart);
      const items = buildOrderItemsFromProducts(products, cart, locale);
      const itemsSubtotalCents = calculateOrderTotal(items);

      const promo = body.promoCode
        ? await getValidatedPromoCode(db, { promoCode: body.promoCode, itemsSubtotalCents }).catch(
            (error: unknown) => {
              throw isPromoCodeError(error) ? new InvalidPromoCode() : error;
            },
          )
        : null;
      const pricing = calculateOrderPricing({
        itemsSubtotalCents,
        vatRate: settings.vatRate,
        discountType: promo?.discountType,
        discountValue: promo?.discountValue,
      });

      // The order and its reservation exist before the customer pays, and end
      // together if they never do.
      const orderId = await db.transaction(async (tx) => {
        await reserveStockOrThrow({ items, transaction: tx });
        const [order] = await tx
          .insert(orderTable)
          .values({
            customerId: viewer.customer?.id,
            itemsSubtotalCents: pricing.itemsSubtotalCents,
            itemsDiscountCents: pricing.itemsDiscountCents ?? 0,
            chargedTotalCents: pricing.chargedTotalCents,
            vatRate: pricing.vatRate,
            includedVatCents: pricing.includedVatCents,
            paymentProvider: provider,
            orderDetails: {
              customer: {
                name: `${recipient.firstName} ${recipient.lastName}`,
                email: recipient.email.trim().toLowerCase(),
                phone: recipient.phone,
              },
              shippingAddress: body.shippingAddress,
            },
            invoiceDetails: getInvoiceDetails(settings),
            appliedPromoCode: promo ? body.promoCode : null,
            preferredLocale: locale,
          })
          .returning({ id: orderTable.id });
        if (!order) throw new Error("Order insert returned no row");

        await tx.insert(orderItemTable).values(
          items.map((item) => ({
            orderId: order.id,
            sku: item.sku,
            name: item.productName,
            quantity: item.quantity,
            unitCostPriceCents: item.unitCostPriceCents,
            unitSalesPriceCents: item.unitPriceCents,
            productId: item.productId,
            vendorId: item.vendorId,
            vendorName: item.vendorName,
          })),
        );
        await jobQueue.enqueue(tx, {
          type: "expirePendingOrder",
          payload: { orderId: order.id },
          options: { startAfter: settings.pendingOrderExpiryMinutes * 60 },
        });
        await enqueueSearchIndexUpdate((job) => jobQueue.enqueue(tx, job), items);
        return order.id;
      });

      const payment = await paymentProvider
        .createPayment({
          orderId,
          amountCents: pricing.chargedTotalCents,
          currency: settings.currency,
          receiptEmail: recipient.email,
          locale,
        })
        .catch(async (error: unknown) => {
          // Without a payment the order can never be paid.
          await db.transaction(async (tx) => {
            await tx.delete(orderTable).where(eq(orderTable.id, orderId));
            await releaseReservedStock({ items, transaction: tx });
          });
          throw error;
        });

      await db
        .update(orderTable)
        .set({ paymentId: payment.paymentId })
        .where(eq(orderTable.id, orderId));

      return respond(
        {
          orderId,
          redirectUrl: "redirectUrl" in payment ? payment.redirectUrl : null,
          clientSecret: "clientSecret" in payment ? payment.clientSecret : null,
        },
        { cookies: [grantOrderAccess(context.env, context.headers, orderId)] },
      );
    }),

  getPaymentMethods: storeRoute
    .get("/checkout/payment-methods")
    .meta({ access: "PUBLIC" })
    .handler(async ({ context: { payments } }) => ({
      // The registry's keys are provider names; Object.keys only knows string.
      providers: Object.keys(payments) as PaymentProviderName[],
      paytrailMethods: (await payments.PAYTRAIL?.getPaymentMethods?.()) ?? [],
    })),

  validatePromoCode: storeRoute
    .post("/checkout/validate-promo-code")
    .meta({
      access: "PUBLIC",
      rateLimit: { name: "promoCode", windowMs: 10 * MINUTE_MS, max: 30 },
    })
    .body(z.object({ promoCode, itemsSubtotalCents: z.int().nonnegative() }))
    .error(PromoCodeNotFound)
    .error(PromoCodeInactive)
    .error(PromoCodeNotStarted)
    .error(PromoCodeExpired)
    .error(PromoCodeUsageLimitReached)
    .error(PromoCodeMinimumItemsValueNotMet)
    .handler(({ body, context }) => getValidatedPromoCode(context.db, body)),
};
