import { routeError } from "@better-rest/server";
import * as z from "zod";

export const InsufficientStock = routeError("INSUFFICIENT_STOCK", {
  status: 409,
  data: z.array(
    z.object({
      sku: z.string(),
      availableStock: z.number(),
    }),
  ),
});

export const PurchaseLimitExceeded = routeError("PURCHASE_LIMIT_EXCEEDED", {
  status: 409,
  data: z.array(
    z.object({
      sku: z.string(),
      purchaseLimit: z.int(),
    }),
  ),
});

export const ProductsNotPurchasable = routeError("PRODUCTS_NOT_PURCHASABLE", {
  status: 400,
  data: z.object({
    skus: z.array(z.string()),
  }),
});

export const PriceMismatch = routeError("PRICE_MISMATCH", {
  status: 409,
  data: z.array(
    z.object({
      sku: z.string(),
      newUnitPriceCents: z.int(),
    }),
  ),
});

export const InvalidPromoCode = routeError("INVALID_PROMO_CODE", {
  status: 400,
});

// A provider the store offered but the backend no longer has enabled, e.g.
// after a configuration change while the checkout page was open.
export const PaymentProviderUnavailable = routeError("PAYMENT_PROVIDER_UNAVAILABLE", {
  status: 409,
});
