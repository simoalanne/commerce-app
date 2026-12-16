import { endOfDay, format, startOfDay } from "date-fns";
import { CalendarIcon, XIcon } from "lucide-react";
import { type Control, Controller, type FieldPath, type FieldValues } from "react-hook-form";

import { Button } from "@/components/shadcn/button";
import { Calendar } from "@/components/shadcn/calendar";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/shadcn/field";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/shadcn/popover";

type PromotionDateFieldProps<TFieldValues extends FieldValues> = {
  control: Control<TFieldValues>;
  name: FieldPath<TFieldValues>;
  label: string;
  description: string;
  /** A start date means the beginning of the chosen day, an end date its end. */
  boundary: "start" | "end";
};

const toDate = (value: unknown) => (typeof value === "string" ? new Date(value) : undefined);

export function PromotionDateField<TFieldValues extends FieldValues>({
  control,
  name,
  label,
  description,
  boundary,
}: PromotionDateFieldProps<TFieldValues>) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => {
        const selected = toDate(field.value);

        return (
          <Field data-invalid={fieldState.invalid}>
            <div className="flex items-center justify-between gap-2">
              <FieldLabel htmlFor={name}>{label}</FieldLabel>
              {selected ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => field.onChange(null)}
                >
                  <XIcon data-icon="inline-start" />
                  Clear
                </Button>
              ) : null}
            </div>
            <Popover>
              <PopoverTrigger
                render={
                  <Button
                    id={name}
                    type="button"
                    variant="outline"
                    className="w-full justify-between font-normal"
                  />
                }
              >
                {selected ? format(selected, "PPP") : "Select date"}
                <CalendarIcon data-icon="inline-end" className="text-muted-foreground" />
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={selected}
                  onSelect={(date) =>
                    field.onChange(
                      date
                        ? (boundary === "start" ? startOfDay(date) : endOfDay(date)).toISOString()
                        : null,
                    )
                  }
                />
              </PopoverContent>
            </Popover>
            <FieldDescription>{description}</FieldDescription>
            {fieldState.error ? <FieldError errors={[fieldState.error]} /> : null}
          </Field>
        );
      }}
    />
  );
}
