import { activeStorefrontProductWhere } from "@/features/catalog/storefront-visibility.ts";
import {
  PriceMismatch,
  ProductsNotPurchasable,
  PurchaseLimitExceeded,
} from "@/features/checkout/checkout-errors.ts";
import type { SupportedLocale } from "@/lib/locales.ts";
import type { Db } from "@/server/db/client.ts";
import type { productTable } from "@/server/db/schema.ts";
import { localize } from "@/server/localized-fields.ts";

import type { CheckoutCart } from "./cart-schema.ts";

type Product = typeof productTable.$inferSelect;

type PurchasableProduct = Pick<
  Product,
  "id" | "sku" | "name" | "vendorId" | "salesPriceCents" | "costPriceCents"
> & { vendor: { name: string } };

export const fetchPurchasableProducts = (db: Db, skus: string[]) =>
  db.query.product.findMany({
    where: activeStorefrontProductWhere({ skus }),
    with: { vendor: { columns: { name: true } } },
  });

export const buildOrderItemsFromProducts = (
  products: PurchasableProduct[],
  cart: CheckoutCart,
  locale: SupportedLocale = "en",
) => {
  const validSkus = new Set(products.map((p) => p.sku));
  const invalidSkus = Object.keys(cart).filter((sku) => !validSkus.has(sku));

  if (invalidSkus.length) {
    throw new ProductsNotPurchasable({ data: { skus: invalidSkus } });
  }
  // Every product was found by a SKU of the cart.
  return products.map((p) => ({
    sku: p.sku,
    productId: p.id,
    productName: localize(p.name, locale) ?? "",
    vendorId: p.vendorId,
    vendorName: p.vendor.name,
    quantity: cart[p.sku]?.quantity ?? 0,
    unitPriceCents: p.salesPriceCents,
    unitCostPriceCents: p.costPriceCents,
  }));
};

export const validateCartPurchaseLimits = (products: Product[], cart: CheckoutCart) => {
  const exceededLimits = products.flatMap((product) => {
    const cartItem = cart[product.sku];
    if (!cartItem || product.purchaseLimitPerOrder <= 0) {
      return [];
    }

    if (cartItem.quantity <= product.purchaseLimitPerOrder) {
      return [];
    }

    return [
      {
        sku: product.sku,
        purchaseLimit: product.purchaseLimitPerOrder,
      },
    ];
  });

  if (exceededLimits.length > 0) {
    throw new PurchaseLimitExceeded({ data: exceededLimits });
  }
};

export const validateCartUnitPrices = (
  products: Pick<Product, "sku" | "salesPriceCents">[],
  cart: CheckoutCart,
) => {
  const changedPrices = products.flatMap((product) => {
    const cartItem = cart[product.sku];
    if (!cartItem) {
      return [];
    }

    const currentUnitPriceCents = product.salesPriceCents;
    if (cartItem.unitPriceCents === currentUnitPriceCents) {
      return [];
    }

    return [
      {
        sku: product.sku,
        newUnitPriceCents: currentUnitPriceCents,
      },
    ];
  });

  if (changedPrices.length > 0) {
    throw new PriceMismatch({ data: changedPrices });
  }
};

export const calculateOrderTotal = (orderItems: { unitPriceCents: number; quantity: number }[]) =>
  orderItems.reduce((sum, item) => sum + item.unitPriceCents * item.quantity, 0);
