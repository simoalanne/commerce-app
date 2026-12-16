import * as z from "zod";

/** Items by SKU, with the price the customer saw when adding. */
const CartSchema = z.record(
  z.string(),
  z.object({ quantity: z.int().positive(), unitPriceCents: z.int().nonnegative() }),
);

export type Cart = z.output<typeof CartSchema>;

// Raise when the shape changes; carts of other versions are dropped.
const CART_VERSION = 1;
const CartCookieSchema = z.object({ version: z.literal(CART_VERSION), items: CartSchema });

export const serializeCart = (items: Cart) =>
  encodeURIComponent(JSON.stringify({ version: CART_VERSION, items }));

/** The stored cart, or an empty one when it is missing or unreadable. */
export const parseCart = (value: string | undefined): Cart => {
  if (!value) return {};
  try {
    return CartCookieSchema.parse(JSON.parse(decodeURIComponent(value))).items;
  } catch {
    return {};
  }
};

/** What the cart needs to know about a product. */
export type CartProduct = {
  sku: string;
  priceCents: number;
  availableStock: number;
  /** 0 means no limit. */
  purchaseLimitPerOrder: number;
};

/** The same bound as the API. */
const MAX_QUANTITY = 99;

export const getMaxQuantity = ({ availableStock, purchaseLimitPerOrder }: CartProduct) =>
  Math.min(availableStock, MAX_QUANTITY, purchaseLimitPerOrder || Infinity);

export const countItems = (cart: Cart) =>
  Object.values(cart).reduce((total, item) => total + item.quantity, 0);

/** The cart with exactly this many of a product, at most what can be bought. */
export const withQuantity = (cart: Cart, product: CartProduct, quantity: number): Cart => {
  const { [product.sku]: _, ...others } = cart;
  const allowed = Math.min(quantity, getMaxQuantity(product));
  if (allowed <= 0) return others;

  // Spread in place, so changing a quantity does not reorder the cart.
  return { ...cart, [product.sku]: { quantity: allowed, unitPriceCents: product.priceCents } };
};

export const withoutSku = (cart: Cart, sku: string): Cart => {
  const { [sku]: _, ...others } = cart;
  return others;
};

/** Why checkout refused the cart, as the API's typed errors tell it. */
export type CartProblem =
  | { code: "PRODUCTS_NOT_PURCHASABLE"; data: { skus: string[] } }
  | { code: "PRICE_MISMATCH"; data: { sku: string; newUnitPriceCents: number }[] }
  | { code: "INSUFFICIENT_STOCK"; data: { sku: string; availableStock: number }[] }
  | { code: "PURCHASE_LIMIT_EXCEEDED"; data: { sku: string; purchaseLimit: number }[] };

/** The cart changed just enough for checkout to accept it. */
export const resolveCartProblem = (cart: Cart, problem: CartProblem): Cart => {
  const update = (sku: string, change: Partial<Cart[string]>) => (items: Cart) => {
    const item = items[sku];
    if (!item) return items;
    const next = { ...item, ...change };
    return next.quantity > 0 ? { ...items, [sku]: next } : withoutSku(items, sku);
  };

  switch (problem.code) {
    case "PRODUCTS_NOT_PURCHASABLE":
      return problem.data.skus.reduce(withoutSku, cart);
    case "PRICE_MISMATCH":
      return problem.data.reduce(
        (items, { sku, newUnitPriceCents }) =>
          update(sku, { unitPriceCents: newUnitPriceCents })(items),
        cart,
      );
    case "INSUFFICIENT_STOCK":
      return problem.data.reduce(
        (items, { sku, availableStock }) => update(sku, { quantity: availableStock })(items),
        cart,
      );
    case "PURCHASE_LIMIT_EXCEEDED":
      return problem.data.reduce(
        (items, { sku, purchaseLimit }) => update(sku, { quantity: purchaseLimit })(items),
        cart,
      );
  }
};
