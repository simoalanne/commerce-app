import { routeError } from "@better-rest/server";
import * as z from "zod";

export const PromoCodeNotFound = routeError("PROMO_CODE_NOT_FOUND", {
  status: 400,
});

export const PromoCodeInactive = routeError("PROMO_CODE_INACTIVE", {
  status: 400,
});

export const PromoCodeNotStarted = routeError("PROMO_CODE_NOT_STARTED", {
  status: 400,
});

export const PromoCodeExpired = routeError("PROMO_CODE_EXPIRED", {
  status: 400,
});

export const PromoCodeUsageLimitReached = routeError("PROMO_CODE_USAGE_LIMIT_REACHED", {
  status: 400,
});

export const PromoCodeMinimumItemsValueNotMet = routeError(
  "PROMO_CODE_MINIMUM_ITEMS_VALUE_NOT_MET",
  {
    status: 400,
    data: z.object({
      minimumItemsValueCents: z.int(),
    }),
  },
);

const promoCodeErrors = [
  PromoCodeNotFound,
  PromoCodeInactive,
  PromoCodeNotStarted,
  PromoCodeExpired,
  PromoCodeUsageLimitReached,
  PromoCodeMinimumItemsValueNotMet,
];

export const isPromoCodeError = (error: unknown) =>
  promoCodeErrors.some((PromoCodeError) => error instanceof PromoCodeError);
