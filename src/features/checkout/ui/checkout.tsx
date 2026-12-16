import { isDefinedError } from "@better-rest/core";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslations } from "use-intl";

import { Button } from "@/components/shadcn/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/shadcn/card";
import { FieldError } from "@/components/shadcn/field";
import { Spinner } from "@/components/shadcn/spinner";
import { useCartLines } from "@/features/cart/cart-products.ts";
import { type Cart, type CartProblem, resolveCartProblem } from "@/features/cart/cart.ts";
import { writeCart } from "@/features/cart/use-cart.ts";
import { useSettings } from "@/features/settings/use-settings.ts";
import { formatMoney } from "@/lib/money.ts";
import { storeApi } from "@/lib/store-api.ts";

import { calculateOrderPricing } from "../order-pricing.ts";
import { AddressFields } from "./address-fields.tsx";
import { CartProblemDialog } from "./cart-problem-dialog.tsx";
import { CheckoutFormSchema, demoCheckoutForm, emptyCheckoutForm } from "./checkout-form.ts";
import type { PaymentMethods } from "./checkout-page.tsx";
import { ContactFields } from "./contact-fields.tsx";
import { OrderSummary } from "./order-summary.tsx";
import { PaymentMethodField } from "./payment-method-field.tsx";
import { usePromoCode } from "./promo-code.tsx";
import {
  findContinuablePayment,
  readStartedPayment,
  rememberStartedPayment,
} from "./started-payment.ts";
import { TermsNotice } from "./terms-notice.tsx";

export function Checkout({ cart, paymentMethods }: { cart: Cart; paymentMethods: PaymentMethods }) {
  const t = useTranslations("checkout");
  const tErrors = useTranslations("checkoutErrors");
  const { currency, vatRate, demoMode, pendingOrderExpiryMinutes } = useSettings();
  const { lines, subtotalCents } = useCartLines(cart);

  // Coming back from the payment page finds the form as it was left.
  const [started] = useState(readStartedPayment);
  const form = useForm({
    resolver: zodResolver(CheckoutFormSchema),
    defaultValues: started?.form ?? {
      ...(demoMode ? demoCheckoutForm : emptyCheckoutForm),
      provider: paymentMethods.providers[0],
    },
  });
  const promo = usePromoCode({ subtotalCents, initialCode: started?.promoCode ?? null });
  const [cartProblem, setCartProblem] = useState<CartProblem | null>(null);
  const createPayment = useMutation(storeApi.checkout.createPayment.mutationOptions());

  const pricing = calculateOrderPricing({
    itemsSubtotalCents: subtotalCents,
    vatRate,
    discountType: promo.discount?.discountType,
    discountValue: promo.discount?.discountValue,
  });

  const pay = form.handleSubmit(async (values) => {
    const { provider, email, phone, firstName, lastName, ...address } = values;
    const body = {
      provider,
      cart,
      recipient: { email, phone, firstName, lastName },
      shippingAddress: { ...address, line2: address.line2 || null },
      ...(promo.discount && promo.code ? { promoCode: promo.code } : {}),
    };
    const request = JSON.stringify(body);

    const continuable = findContinuablePayment(request, pendingOrderExpiryMinutes);
    if (continuable) return leaveTo(continuable);

    try {
      const { orderId, redirectUrl } = (await createPayment.mutateAsync({ body })).body;
      if (!redirectUrl) throw new Error("The payment provider has no payment page");
      rememberStartedPayment({
        orderId,
        redirectUrl,
        request,
        form: values,
        promoCode: promo.code,
      });
      return leaveTo(redirectUrl);
    } catch (error) {
      if (!isDefinedError(error, storeApi.checkout.createPayment.fetch)) {
        form.setError("root", { message: tErrors("unexpected") });
        return;
      }
      switch (error.code) {
        case "PRODUCTS_NOT_PURCHASABLE":
        case "PRICE_MISMATCH":
        case "INSUFFICIENT_STOCK":
        case "PURCHASE_LIMIT_EXCEEDED":
          setCartProblem(error);
          return;
        case "INVALID_PROMO_CODE":
          promo.remove();
          form.setError("root", { message: tErrors("invalidPromoCode") });
          return;
        case "RATE_LIMIT_EXCEEDED":
          form.setError("root", { message: tErrors("tooManyRequests") });
          return;
        default:
          form.setError("root", { message: tErrors("unexpected") });
      }
    }
  });

  return (
    <form
      noValidate
      onSubmit={(event) => void pay(event)}
      className="grid items-start gap-6 lg:grid-cols-5"
    >
      <div className="flex flex-col gap-6 lg:col-span-3">
        <Card>
          <CardHeader>
            <CardTitle>{t("contact")}</CardTitle>
          </CardHeader>
          <CardContent>
            <ContactFields control={form.control} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t("address")}</CardTitle>
          </CardHeader>
          <CardContent>
            <AddressFields control={form.control} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t("payment")}</CardTitle>
          </CardHeader>
          <CardContent>
            <PaymentMethodField control={form.control} paymentMethods={paymentMethods} />
          </CardContent>
        </Card>
      </div>

      <Card className="lg:sticky lg:top-24 lg:col-span-2">
        <CardHeader>
          <CardTitle>{t("summary")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <OrderSummary lines={lines} pricing={pricing} promo={promo} />
          <FieldError errors={[form.formState.errors.root]} />
          <Button type="submit" size="lg" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? <Spinner data-icon="inline-start" /> : null}
            {t("pay", { total: formatMoney(pricing.chargedTotalCents, currency) })}
          </Button>
          <div className="flex flex-col gap-1 text-xs text-muted-foreground">
            <p>{t("reservation", { minutes: pendingOrderExpiryMinutes })}</p>
            <TermsNotice />
          </div>
        </CardContent>
      </Card>

      <CartProblemDialog
        problem={cartProblem}
        lines={lines}
        onClose={() => setCartProblem(null)}
        onAccept={(problem) => {
          writeCart(resolveCartProblem(cart, problem));
          setCartProblem(null);
        }}
      />
    </form>
  );
}

/** Leaves the app. Never resolves, so the form stays busy until the browser has left. */
const leaveTo = (url: string) => {
  window.location.assign(url);
  return new Promise<void>(() => {});
};
