import { Link } from "@tanstack/react-router";
import { ShoppingBagIcon, TrashIcon } from "lucide-react";
import { createContext, type ReactNode, useContext, useMemo, useState } from "react";
import { useTranslations } from "use-intl";

import { ButtonLink } from "@/components/button-link.tsx";
import { Button } from "@/components/shadcn/button";
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/shadcn/empty";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/shadcn/item";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/shadcn/sheet";
import { Skeleton } from "@/components/shadcn/skeleton";
import { useSettings } from "@/features/settings/use-settings.ts";
import { formatMoney } from "@/lib/money.ts";

import { useCartLines } from "./cart-products.ts";
import { countItems, getMaxQuantity } from "./cart.ts";
import { QuantityInput } from "./quantity-input.tsx";
import { removeFromCart, setCartQuantity, useCart } from "./use-cart.ts";

const CartSheetContext = createContext<{ openCart: () => void } | null>(null);

/** Opens the cart from anywhere in the store. */
export const useCartSheet = () => {
  const context = useContext(CartSheetContext);
  if (!context) throw new Error("useCartSheet must be used within CartSheetProvider");
  return context;
};

export function CartSheetProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const value = useMemo(() => ({ openCart: () => setIsOpen(true) }), []);

  return (
    <CartSheetContext value={value}>
      {children}
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetContent className="w-full sm:max-w-md">
          <CartSheetContent close={() => setIsOpen(false)} />
        </SheetContent>
      </Sheet>
    </CartSheetContext>
  );
}

function CartSheetContent({ close }: { close: () => void }) {
  const t = useTranslations("cart");
  const { currency } = useSettings();
  const cart = useCart();
  const { lines, subtotalCents } = useCartLines(cart);

  return (
    <>
      <SheetHeader>
        <SheetTitle>{t("title")}</SheetTitle>
        <SheetDescription>{t("description", { count: countItems(cart) })}</SheetDescription>
      </SheetHeader>

      {lines.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ShoppingBagIcon />
            </EmptyMedia>
            <EmptyTitle>{t("emptyTitle")}</EmptyTitle>
          </EmptyHeader>
          <EmptyContent>
            <ButtonLink variant="outline" to="/products" onClick={close}>
              {t("continueShopping")}
            </ButtonLink>
          </EmptyContent>
        </Empty>
      ) : (
        <>
          <ItemGroup className="flex-1 overflow-y-auto px-4">
            {lines.map(({ sku, quantity, product }) => {
              if (product === undefined) return <Skeleton key={sku} className="h-20 w-full" />;

              const maxQuantity = product ? getMaxQuantity(product) : 0;
              return (
                <Item key={sku} variant="outline" size="sm" role="listitem">
                  {product?.imageUrl ? (
                    <ItemMedia variant="image" className="size-14">
                      <img src={product.imageUrl} alt="" />
                    </ItemMedia>
                  ) : null}
                  <ItemContent>
                    <ItemTitle>
                      {product ? (
                        <Link
                          to="/products/$slug"
                          params={{ slug: product.slug }}
                          onClick={close}
                          className="hover:underline"
                        >
                          {product.name}
                        </Link>
                      ) : (
                        sku
                      )}
                    </ItemTitle>
                    <ItemDescription>
                      {product
                        ? t("unitPrice", { price: formatMoney(product.priceCents, currency) })
                        : t("unavailable")}
                    </ItemDescription>
                    {product && quantity > maxQuantity ? (
                      <p className="text-sm text-destructive">
                        {t("onlyAvailable", { count: maxQuantity })}
                      </p>
                    ) : null}
                  </ItemContent>
                  <ItemActions>
                    {product ? (
                      <QuantityInput
                        size="sm"
                        value={quantity}
                        max={maxQuantity}
                        onChange={(next) => setCartQuantity(product, next)}
                      />
                    ) : null}
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t("remove", { name: product?.name ?? sku })}
                      onClick={() => removeFromCart(sku)}
                    >
                      <TrashIcon />
                    </Button>
                  </ItemActions>
                </Item>
              );
            })}
          </ItemGroup>
          <SheetFooter className="border-t">
            <div className="flex items-center justify-between font-medium">
              <span>{t("subtotal")}</span>
              <span className="tabular-nums">{formatMoney(subtotalCents, currency)}</span>
            </div>
            <ButtonLink className="h-12 text-base" to="/checkout" onClick={close}>
              {t("checkout")}
            </ButtonLink>
          </SheetFooter>
        </>
      )}
    </>
  );
}
