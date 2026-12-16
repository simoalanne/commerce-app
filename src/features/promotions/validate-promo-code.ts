import { isAfter, isBefore } from "date-fns";

import type { Db } from "@/server/db/client.ts";

import {
  PromoCodeExpired,
  PromoCodeInactive,
  PromoCodeMinimumItemsValueNotMet,
  PromoCodeNotFound,
  PromoCodeNotStarted,
  PromoCodeUsageLimitReached,
} from "./promo-code-errors.ts";

/** The code's discount for a cart of this value, or a typed error telling why not. */
export const getValidatedPromoCode = async (
  db: Db,
  { promoCode, itemsSubtotalCents }: { promoCode: string; itemsSubtotalCents: number },
) => {
  const promo = await db.query.promotionCode.findFirst({ where: { code: promoCode } });
  const now = new Date();

  if (!promo) throw new PromoCodeNotFound();
  if (!promo.isActive) throw new PromoCodeInactive();
  if (promo.validFrom && isBefore(now, promo.validFrom)) throw new PromoCodeNotStarted();
  if (promo.validUntil && isAfter(now, promo.validUntil)) throw new PromoCodeExpired();
  if (promo.usageLimit && promo.timesUsed >= promo.usageLimit) {
    throw new PromoCodeUsageLimitReached();
  }

  const { discountType, discountValue, minimumItemsValueCents } = promo;
  if (minimumItemsValueCents && itemsSubtotalCents < minimumItemsValueCents) {
    throw new PromoCodeMinimumItemsValueNotMet({ data: { minimumItemsValueCents } });
  }

  return { discountType, discountValue, minimumItemsValueCents };
};
