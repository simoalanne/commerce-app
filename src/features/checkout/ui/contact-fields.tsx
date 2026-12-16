import { useTranslations } from "use-intl";

import { FieldGroup } from "@/components/shadcn/field";

import { type CheckoutControl, TextField } from "./text-field.tsx";

export function ContactFields({ control }: { control: CheckoutControl }) {
  const t = useTranslations("checkout");

  return (
    <FieldGroup>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          control={control}
          name="firstName"
          label={t("firstName")}
          autoComplete="given-name"
        />
        <TextField
          control={control}
          name="lastName"
          label={t("lastName")}
          autoComplete="family-name"
        />
      </div>
      <TextField
        control={control}
        name="email"
        type="email"
        label={t("email")}
        autoComplete="email"
      />
      <TextField
        control={control}
        name="phone"
        type="tel"
        label={t("phone")}
        description={t("phoneHint")}
        autoComplete="tel"
      />
    </FieldGroup>
  );
}
