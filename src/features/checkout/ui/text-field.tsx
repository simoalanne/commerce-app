import { type Control, Controller, type FieldPath } from "react-hook-form";

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/shadcn/field";
import { Input } from "@/components/shadcn/input";

import type { CheckoutFormValues } from "./checkout-form.ts";

export type CheckoutControl = Control<CheckoutFormValues>;

export function TextField({
  control,
  name,
  label,
  description,
  type = "text",
  autoComplete,
}: {
  control: CheckoutControl;
  name: Exclude<FieldPath<CheckoutFormValues>, "provider">;
  label: string;
  description?: string;
  type?: "text" | "email" | "tel";
  autoComplete: string;
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={name}>{label}</FieldLabel>
          <Input
            {...field}
            id={name}
            type={type}
            autoComplete={autoComplete}
            aria-invalid={fieldState.invalid}
          />
          {description ? <FieldDescription>{description}</FieldDescription> : null}
          <FieldError errors={[fieldState.error]} />
        </Field>
      )}
    />
  );
}
