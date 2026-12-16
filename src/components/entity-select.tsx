import { useSuspenseQuery } from "@tanstack/react-query";

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/shadcn/combobox";
import { Input } from "@/components/shadcn/input";

import { AsyncBoundary } from "./async-boundary.tsx";
import type { SuspenseOptions } from "./entity-page.tsx";

type EntityOption = { id: number; name: string };

type EntitySelectProps = {
  id?: string;
  /** e.g. `adminApi.x.getOptionsForForm.queryOptions({ select: (r) => r.body })` */
  options: SuspenseOptions<EntityOption[]>;
  value: number | null;
  onChange: (value: number | null) => void;
  placeholder?: string;
  disabled?: boolean;
  /** Lets the choice be removed. */
  clearable?: boolean;
  invalid?: boolean;
};

/** A searchable choice of one entity, such as a product's vendor. */
export function EntitySelect(props: EntitySelectProps) {
  return (
    <AsyncBoundary
      loadingFallback={<Input id={props.id} disabled placeholder="Loading…" />}
      errorFallback={<Input id={props.id} disabled placeholder="Could not load the options" />}
    >
      <EntitySelectContent {...props} />
    </AsyncBoundary>
  );
}

function EntitySelectContent({
  id,
  options: optionsQuery,
  value,
  onChange,
  placeholder = "Select…",
  disabled = false,
  clearable = false,
  invalid = false,
}: EntitySelectProps) {
  const { data: options } = useSuspenseQuery(optionsQuery);

  return (
    <Combobox
      items={options}
      value={options.find((option) => option.id === value) ?? null}
      onValueChange={(option) => onChange(option?.id ?? null)}
      itemToStringLabel={(option) => option.name}
      isItemEqualToValue={(option, selected) => option.id === selected.id}
      disabled={disabled}
    >
      <ComboboxInput
        id={id}
        className="w-full"
        placeholder={placeholder}
        disabled={disabled}
        showClear={clearable && value !== null}
        aria-invalid={invalid}
      />
      <ComboboxContent>
        <ComboboxEmpty>Nothing found.</ComboboxEmpty>
        <ComboboxList>
          {(option: EntityOption) => (
            <ComboboxItem key={option.id} value={option}>
              {option.name}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
