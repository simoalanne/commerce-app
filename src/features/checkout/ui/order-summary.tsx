import { useTranslations } from "use-intl";

import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/shadcn/item";
import { Skeleton } from "@/components/shadcn/skeleton";
import type { useCartLines } from "@/features/cart/cart-products.ts";
import { useSettings } from "@/features/settings/use-settings.ts";
import { formatMoney } from "@/lib/money.ts";

import type { calculateOrderPricing } from "../order-pricing.ts";
import { PriceRow } from "./price-row.tsx";
import { type PromoCode, PromoCodeField } from "./promo-code.tsx";

export function OrderSummary({
  lines,
  pricing,
  promo,
}: {
  lines: ReturnType<typeof useCartLines>["lines"];
  pricing: ReturnType<typeof calculateOrderPricing>;
  promo: PromoCode;
}) {
  const t = useTranslations("checkout");
  const tCart = useTranslations("cart");
  const { currency } = useSettings();
  const money = (cents: number) => formatMoney(cents, currency);

  return (
    <>
      <ItemGroup>
        {lines.map(({ sku, quantity, unitPriceCents, product }) =>
          product === undefined ? (
            <Skeleton key={sku} className="h-12 w-full" />
          ) : (
            <Item key={sku} size="sm" role="listitem" className="px-0 py-0">
              {product?.imageUrl ? (
                <ItemMedia variant="image" className="size-12">
                  <img src={product.imageUrl} alt="" />
                </ItemMedia>
              ) : null}
              <ItemContent>
                <ItemTitle>{product?.name ?? sku}</ItemTitle>
                <ItemDescription>
                  {product ? t("quantity", { quantity }) : tCart("unavailable")}
                </ItemDescription>
              </ItemContent>
              <span className="tabular-nums">
                {money((product?.priceCents ?? unitPriceCents) * quantity)}
              </span>
            </Item>
          ),
        )}
      </ItemGroup>

      <PromoCodeField promo={promo} />

      <dl className="flex flex-col gap-1.5 text-sm">
        <PriceRow label={t("subtotal")} value={money(pricing.itemsSubtotalCents)} />
        {pricing.itemsDiscountCents ? (
          <PriceRow
            label={t("discount", { code: promo.code ?? "" })}
            value={money(-pricing.itemsDiscountCents)}
          />
        ) : null}
        <PriceRow label={t("total")} value={money(pricing.chargedTotalCents)} isTotal />
        <PriceRow
          label={t("includedVat", { rate: pricing.vatRate })}
          value={money(pricing.includedVatCents)}
          isNote
        />
      </dl>
    </>
  );
}
