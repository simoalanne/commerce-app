import { useSyncExternalStore } from "react";

import {
  type Cart,
  type CartProduct,
  getMaxQuantity,
  parseCart,
  serializeCart,
  withoutSku,
  withQuantity,
} from "./cart.ts";

// The cart lives in a cookie, and the cookie is the only copy: tabs, the back
// button and reloads all read the same one.
const COOKIE_NAME = "cart";
const MAX_AGE_SECONDS = 30 * 24 * 60 * 60;
const EMPTY: Cart = {};

const listeners = new Set<() => void>();
let lastRead: { raw: string | undefined; cart: Cart } = { raw: undefined, cart: EMPTY };

export const readCart = (): Cart => {
  const raw = document.cookie
    .split("; ")
    .find((part) => part.startsWith(`${COOKIE_NAME}=`))
    ?.slice(COOKIE_NAME.length + 1);
  // The same object until the cookie changes, as useSyncExternalStore requires.
  if (raw !== lastRead.raw) lastRead = { raw, cart: raw ? parseCart(raw) : EMPTY };
  return lastRead.cart;
};

const notifyListeners = () => {
  for (const listener of listeners) listener();
};

export const writeCart = (cart: Cart) => {
  const isEmpty = Object.keys(cart).length === 0;
  document.cookie = [
    `${COOKIE_NAME}=${isEmpty ? "" : serializeCart(cart)}`,
    "Path=/",
    `Max-Age=${isEmpty ? 0 : MAX_AGE_SECONDS}`,
    "SameSite=Lax",
  ].join("; ");
  notifyListeners();
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  // Another tab may have changed it, or the page came back from the cache.
  window.addEventListener("focus", notifyListeners);
  window.addEventListener("pageshow", notifyListeners);
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    window.removeEventListener("focus", notifyListeners);
    window.removeEventListener("pageshow", notifyListeners);
  };
};

/** The visitor's cart. Empty while rendering on the server. */
export const useCart = () => useSyncExternalStore(subscribe, readCart, () => EMPTY);

export const setCartQuantity = (product: CartProduct, quantity: number) =>
  writeCart(withQuantity(readCart(), product, quantity));

export const removeFromCart = (sku: string) => writeCart(withoutSku(readCart(), sku));

/**
 * Adds as many as stock and the purchase limit allow. Tells how many were
 * added and how many are in the cart now. Used by the product page and the
 * assistant, so both follow the same limits.
 */
export const addToCart = (product: CartProduct, quantity: number) => {
  const before = readCart()[product.sku]?.quantity ?? 0;
  setCartQuantity(product, before + quantity);
  const inCart = readCart()[product.sku]?.quantity ?? 0;

  return { added: inCart - before, inCart, maxQuantity: getMaxQuantity(product) };
};
