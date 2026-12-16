import { Controller } from "react-hook-form";
import { useTranslations } from "use-intl";

import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldTitle,
} from "@/components/shadcn/field";
import { RadioGroup, RadioGroupItem } from "@/components/shadcn/radio-group";
import { useSettings } from "@/features/settings/use-settings.ts";

import type { PaymentMethods } from "./checkout-page.tsx";
import type { CheckoutControl } from "./text-field.tsx";

/** Enough logos to recognize the service, not a wall of them. */
const MAX_LOGOS = 8;

export function PaymentMethodField({
  control,
  paymentMethods: { providers, paytrailMethods },
}: {
  control: CheckoutControl;
  paymentMethods: PaymentMethods;
}) {
  const t = useTranslations("checkout");
  const { demoMode } = useSettings();
  const options = [
    {
      provider: "PAYTRAIL" as const,
      title: t("paytrail"),
      description: demoMode ? t("paytrailDemoDescription") : t("paytrailDescription"),
      logos: paytrailMethods.slice(0, MAX_LOGOS),
    },
    { provider: "TEST" as const, title: t("test"), description: t("testDescription"), logos: [] },
  ].filter(({ provider }) => providers.includes(provider));

  return (
    <Controller
      control={control}
      name="provider"
      render={({ field, fieldState }) => (
        <>
          <RadioGroup
            value={field.value}
            onValueChange={field.onChange}
            aria-label={t("payment")}
            aria-invalid={fieldState.invalid}
          >
            {options.map(({ provider, title, description, logos }) => (
              <FieldLabel key={provider} htmlFor={`provider-${provider}`}>
                <Field orientation="horizontal">
                  <FieldContent>
                    <FieldTitle>{title}</FieldTitle>
                    <FieldDescription>{description}</FieldDescription>
                    {logos.length > 0 ? (
                      <span className="mt-1 flex flex-wrap items-center gap-2">
                        {logos.map((logo) => (
                          <img key={logo.id} src={logo.imageUrl} alt={logo.name} className="h-6" />
                        ))}
                      </span>
                    ) : null}
                  </FieldContent>
                  <RadioGroupItem value={provider} id={`provider-${provider}`} />
                </Field>
              </FieldLabel>
            ))}
          </RadioGroup>
          <FieldError errors={[fieldState.error]} />
        </>
      )}
    />
  );
}
