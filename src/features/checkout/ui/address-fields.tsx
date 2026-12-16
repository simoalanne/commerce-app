import { Controller } from "react-hook-form";
import { useTranslations } from "use-intl";

import { Field, FieldGroup, FieldLabel } from "@/components/shadcn/field";
import { NativeSelect, NativeSelectOption } from "@/components/shadcn/native-select";
import { locale } from "@/lib/i18n.ts";

import { countries } from "./checkout-form.ts";
import { type CheckoutControl, TextField } from "./text-field.tsx";

const countryNames = new Intl.DisplayNames(locale, { type: "region" });

export function AddressFields({ control }: { control: CheckoutControl }) {
  const t = useTranslations("checkout");

  return (
    <FieldGroup>
      <TextField control={control} name="line1" label={t("line1")} autoComplete="address-line1" />
      <TextField control={control} name="line2" label={t("line2")} autoComplete="address-line2" />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          control={control}
          name="postalCode"
          label={t("postalCode")}
          autoComplete="postal-code"
        />
        <TextField control={control} name="city" label={t("city")} autoComplete="address-level2" />
      </div>
      <Controller
        control={control}
        name="country"
        render={({ field }) => (
          <Field>
            <FieldLabel htmlFor="country">{t("country")}</FieldLabel>
            <NativeSelect {...field} id="country" autoComplete="country" className="w-full">
              {countries.map((code) => (
                <NativeSelectOption key={code} value={code}>
                  {countryNames.of(code)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
        )}
      />
    </FieldGroup>
  );
}
