import { type Control, Controller, type FieldPath, type FieldValues } from "react-hook-form";

import { Button } from "@/components/shadcn/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/shadcn/field";
import { Input } from "@/components/shadcn/input";

type ColorFieldProps<TFieldValues extends FieldValues> = {
  control: Control<TFieldValues>;
  name: FieldPath<TFieldValues>;
  label: string;
  description: string;
};

const hexColor = /^#[0-9a-fA-F]{6}$/;

/** A native color input beside a hex field. Null means the theme's own color. */
export function ColorField<TFieldValues extends FieldValues>({
  control,
  name,
  label,
  description,
}: ColorFieldProps<TFieldValues>) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => {
        const value = typeof field.value === "string" ? field.value : null;

        return (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={name}>{label}</FieldLabel>
            <div className="flex items-center gap-2">
              <input
                type="color"
                aria-label={`${label} picker`}
                className="size-8 shrink-0 cursor-pointer rounded-lg border border-input bg-transparent p-0.5"
                value={value !== null && hexColor.test(value) ? value : "#000000"}
                onChange={(event) => field.onChange(event.target.value)}
              />
              <Input
                id={name}
                className="w-32"
                placeholder="Theme default"
                value={value ?? ""}
                aria-invalid={fieldState.invalid}
                onChange={(event) => field.onChange(event.target.value.trim() || null)}
                onBlur={field.onBlur}
              />
              {value !== null ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => field.onChange(null)}
                >
                  Use the default
                </Button>
              ) : null}
            </div>
            <FieldDescription>{description}</FieldDescription>
            {fieldState.error ? <FieldError errors={[fieldState.error]} /> : null}
          </Field>
        );
      }}
    />
  );
}
