import type { Control, FieldPath, FieldValues } from "react-hook-form";
import { Controller } from "react-hook-form";

import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/shadcn/input-group";

interface NumberInputProps<TFieldValues extends FieldValues> {
  control: Control<TFieldValues>;
  name: FieldPath<TFieldValues>;
  min?: number;
  max?: number;
  step?: number;
  startSymbol?: string;
  endSymbol?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  id?: string;
  emptyValue?: number | null;
  /** The field holds integer cents; the input shows and accepts whole units. */
  cents?: boolean;
  onValueChange?: (value: number | null) => void;
}

export function NumberInput<TFieldValues extends FieldValues>({
  control,
  name,
  min,
  max,
  step,
  startSymbol,
  endSymbol,
  placeholder,
  disabled,
  className,
  id,
  emptyValue,
  cents = false,
  onValueChange,
}: NumberInputProps<TFieldValues>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <InputGroup className={className} data-disabled={disabled}>
          {startSymbol ? (
            <InputGroupAddon>
              <InputGroupText>{startSymbol}</InputGroupText>
            </InputGroupAddon>
          ) : null}
          <InputGroupInput
            id={id}
            type="number"
            inputMode="decimal"
            value={field.value == null ? "" : cents ? field.value / 100 : field.value}
            onChange={(e) => {
              let raw = e.target.value;

              if (raw === "") {
                if (emptyValue !== undefined) {
                  field.onChange(emptyValue);
                  onValueChange?.(emptyValue);
                }
                return;
              }

              raw = raw.replace(",", ".");

              // replace leading zero on first digit
              if (raw.length === 2 && raw.startsWith("0") && raw[1] !== ".") {
                raw = raw.slice(1);
              }

              raw = raw.replace(/^0+(?=\d)/, "");

              const parsed = cents ? Math.round(Number(raw) * 100) : Number(raw);

              if (!Number.isNaN(parsed)) {
                field.onChange(parsed);
                onValueChange?.(parsed);
              }
            }}
            onBlur={field.onBlur}
            name={field.name}
            ref={field.ref}
            min={min}
            max={max}
            step={step}
            placeholder={placeholder}
            disabled={disabled}
            aria-invalid={fieldState.invalid}
          />
          {endSymbol ? (
            <InputGroupAddon align="inline-end">
              <InputGroupText>{endSymbol}</InputGroupText>
            </InputGroupAddon>
          ) : null}
        </InputGroup>
      )}
    />
  );
}
