import type { InferClientResponse } from "@better-rest/core";
import { useHydrated } from "@tanstack/react-router";
import { InfoIcon, ShoppingBagIcon } from "lucide-react";
import { useEffect } from "react";
import { useTranslations } from "use-intl";

import { ButtonLink } from "@/components/button-link.tsx";
import { Alert, AlertDescription, AlertTitle } from "@/components/shadcn/alert";
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/shadcn/empty";
import { Skeleton } from "@/components/shadcn/skeleton";
import { useCart } from "@/features/cart/use-cart.ts";
import { useSettings } from "@/features/settings/use-settings.ts";
import type { storeClient } from "@/lib/store-api.ts";

import { Checkout } from "./checkout.tsx";
import { cancelStartedPayment } from "./started-payment.ts";

export type PaymentMethods = InferClientResponse<
  typeof storeClient.checkout.getPaymentMethods
>["body"];

export function CheckoutPage({
  paymentMethods,
  isCanceled,
}: {
  paymentMethods: PaymentMethods;
  isCanceled: boolean;
}) {
  const t = useTranslations("checkout");
  const { demoMode } = useSettings();
  const cart = useCart();
  // The cart and an unfinished payment are known only in the browser.
  const isHydrated = useHydrated();

  useEffect(() => {
    if (isCanceled) cancelStartedPayment();
  }, [isCanceled]);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-semibold tracking-tight">{t("title")}</h1>
      {isCanceled ? (
        <Alert role="status">
          <InfoIcon />
          <AlertDescription>{t("canceledNotice")}</AlertDescription>
        </Alert>
      ) : null}
      {demoMode ? (
        <Alert role="note">
          <InfoIcon />
          <AlertTitle>{t("demoTitle")}</AlertTitle>
          <AlertDescription>{t("demoDescription")}</AlertDescription>
        </Alert>
      ) : null}
      {!isHydrated ? (
        <Skeleton className="h-96 w-full" />
      ) : Object.keys(cart).length === 0 ? (
        <EmptyCart />
      ) : (
        <Checkout cart={cart} paymentMethods={paymentMethods} />
      )}
    </div>
  );
}

function EmptyCart() {
  const t = useTranslations("cart");

  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <ShoppingBagIcon />
        </EmptyMedia>
        <EmptyTitle>{t("emptyTitle")}</EmptyTitle>
      </EmptyHeader>
      <EmptyContent>
        <ButtonLink to="/products">{t("continueShopping")}</ButtonLink>
      </EmptyContent>
    </Empty>
  );
}
