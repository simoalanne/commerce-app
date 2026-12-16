import { isDefinedError } from "@better-rest/core";
import { useQuery } from "@tanstack/react-query";
import { XIcon } from "lucide-react";
import { useState } from "react";
import { useTranslations } from "use-intl";

import { Button } from "@/components/shadcn/button";
import { Field, FieldError, FieldLabel } from "@/components/shadcn/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/shadcn/input-group";
import { Spinner } from "@/components/shadcn/spinner";
import { useSettings } from "@/features/settings/use-settings.ts";
import { formatMoney } from "@/lib/money.ts";
import { storeApi } from "@/lib/store-api.ts";

/**
 * The chosen promotion code, checked against the cart's current value: a cart
 * that becomes too small loses the discount, and gets it back when it grows.
 */
export const usePromoCode = ({
  subtotalCents,
  initialCode,
}: {
  subtotalCents: number;
  initialCode: string | null;
}) => {
  const [code, setCode] = useState(initialCode);
  const check = useQuery(
    storeApi.checkout.validatePromoCode.queryOptions({
      request: { body: { promoCode: code ?? "", itemsSubtotalCents: subtotalCents } },
      select: (response) => response.body,
      enabled: code !== null,
      retry: false,
    }),
  );

  return {
    code,
    discount: code === null ? undefined : check.data,
    error: code === null ? null : check.error,
    isChecking: check.isFetching,
    apply: (value: string) => setCode(value.trim().toUpperCase() || null),
    remove: () => setCode(null),
  };
};

export type PromoCode = ReturnType<typeof usePromoCode>;

export function PromoCodeField({ promo }: { promo: PromoCode }) {
  const t = useTranslations("checkout");
  const [draft, setDraft] = useState(promo.code ?? "");
  const message = usePromoCodeMessage(promo.error);

  if (promo.discount) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-sm">
        <span className="font-medium">{promo.code}</span>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t("promoCodeRemove")}
          onClick={() => {
            promo.remove();
            setDraft("");
          }}
        >
          <XIcon />
        </Button>
      </div>
    );
  }

  return (
    <Field data-invalid={message !== null}>
      <FieldLabel htmlFor="promo-code">{t("promoCode")}</FieldLabel>
      <InputGroup>
        <InputGroupInput
          id="promo-code"
          value={draft}
          autoComplete="off"
          aria-invalid={message !== null}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            // Enter would otherwise submit the whole checkout.
            event.preventDefault();
            promo.apply(draft);
          }}
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton disabled={promo.isChecking} onClick={() => promo.apply(draft)}>
            {promo.isChecking ? <Spinner /> : null}
            {t("promoCodeApply")}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      {message ? <FieldError>{message}</FieldError> : null}
    </Field>
  );
}

const usePromoCodeMessage = (error: PromoCode["error"]) => {
  const t = useTranslations("promoCodeErrors");
  const { currency } = useSettings();

  if (!error) return null;
  if (!isDefinedError(error)) return t("unexpected");
  switch (error.code) {
    case "PROMO_CODE_NOT_FOUND":
      return t("notFound");
    case "PROMO_CODE_INACTIVE":
      return t("inactive");
    case "PROMO_CODE_NOT_STARTED":
      return t("notStarted");
    case "PROMO_CODE_EXPIRED":
      return t("expired");
    case "PROMO_CODE_USAGE_LIMIT_REACHED":
      return t("usageLimitReached");
    case "PROMO_CODE_MINIMUM_ITEMS_VALUE_NOT_MET":
      return t("minimumNotMet", {
        minimum: formatMoney(error.data.minimumItemsValueCents, currency),
      });
    default:
      return t("unexpected");
  }
};
