import {
  type Cart,
  countItems,
  getMaxQuantity,
  parseCart,
  resolveCartProblem,
  serializeCart,
  withoutSku,
  withQuantity,
} from "./cart.ts";

const product = { sku: "A", priceCents: 500, availableStock: 3, purchaseLimitPerOrder: 0 };
const cart: Cart = {
  A: { quantity: 2, unitPriceCents: 500 },
  B: { quantity: 1, unitPriceCents: 900 },
};

describe("cart", () => {
  it("survives being stored, and starts empty when the stored value is unreadable", () => {
    expect(parseCart(serializeCart(cart))).toEqual(cart);
    expect(parseCart(undefined)).toEqual({});
    expect(parseCart("%7Bbroken")).toEqual({});
    expect(parseCart(encodeURIComponent('{"version":0,"items":{}}'))).toEqual({});
  });

  it("allows at most the stock and the purchase limit", () => {
    expect(getMaxQuantity(product)).toBe(3);
    expect(getMaxQuantity({ ...product, purchaseLimitPerOrder: 2 })).toBe(2);
    expect(getMaxQuantity({ ...product, availableStock: 1000 })).toBe(99);
  });

  it("sets a quantity within what can be bought, and removes at zero", () => {
    expect(withQuantity({}, product, 10)).toEqual({ A: { quantity: 3, unitPriceCents: 500 } });
    expect(withQuantity(cart, product, 0)).toEqual({ B: cart.B });
    expect(withQuantity({}, { ...product, availableStock: 0 }, 1)).toEqual({});
  });

  it("keeps the order of items when a quantity changes", () => {
    expect(Object.keys(withQuantity(cart, product, 1))).toEqual(["A", "B"]);
  });

  it("counts and removes items", () => {
    expect(countItems(cart)).toBe(3);
    expect(withoutSku(cart, "A")).toEqual({ B: cart.B });
  });
});

describe("resolveCartProblem", () => {
  it("removes products that cannot be bought", () => {
    expect(
      resolveCartProblem(cart, { code: "PRODUCTS_NOT_PURCHASABLE", data: { skus: ["A", "X"] } }),
    ).toEqual({ B: cart.B });
  });

  it("takes over new prices", () => {
    expect(
      resolveCartProblem(cart, {
        code: "PRICE_MISMATCH",
        data: [{ sku: "B", newUnitPriceCents: 950 }],
      }),
    ).toEqual({ ...cart, B: { quantity: 1, unitPriceCents: 950 } });
  });

  it("lowers quantities to the stock or limit, and drops what is sold out", () => {
    expect(
      resolveCartProblem(cart, {
        code: "INSUFFICIENT_STOCK",
        data: [
          { sku: "A", availableStock: 1 },
          { sku: "B", availableStock: 0 },
        ],
      }),
    ).toEqual({ A: { quantity: 1, unitPriceCents: 500 } });
    expect(
      resolveCartProblem(cart, {
        code: "PURCHASE_LIMIT_EXCEEDED",
        data: [{ sku: "A", purchaseLimit: 1 }],
      }).A,
    ).toEqual({ quantity: 1, unitPriceCents: 500 });
  });
});
