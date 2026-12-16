import type { ReactNode } from "react";
import { useId } from "react";
import { useTranslations } from "use-intl";

import { Checkbox } from "@/components/shadcn/checkbox";
import { Field, FieldLabel } from "@/components/shadcn/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/shadcn/input-group";
import { useSettings } from "@/features/settings/use-settings.ts";
import { locale } from "@/lib/i18n.ts";

import { type ProductListUrl, splitSlugs, toggleSlug } from "./product-list-url.ts";

type Option = { slug: string; name: string };

export type ProductFiltersProps = {
  url: ProductListUrl;
  categories: Option[];
  vendors: Option[];
  onChange: (change: Partial<ProductListUrl>) => void;
};

/** Every change applies at once. Shown beside the list, or in a sheet on small screens. */
export function ProductFilters({ url, categories, vendors, onChange }: ProductFiltersProps) {
  const t = useTranslations("products");

  return (
    <div className="flex flex-col gap-8">
      <FilterGroup title={t("categories")}>
        <SlugCheckboxes
          options={categories}
          value={url.category}
          onChange={(category) => onChange({ category })}
        />
      </FilterGroup>
      <FilterGroup title={t("vendors")}>
        <SlugCheckboxes
          options={vendors}
          value={url.vendor}
          onChange={(vendor) => onChange({ vendor })}
        />
      </FilterGroup>
      <FilterGroup title={t("price")}>
        <div className="flex gap-2">
          <PriceInput
            label={t("minPrice")}
            placeholder={t("from")}
            value={url.min}
            onChange={(min) => onChange({ min })}
          />
          <PriceInput
            label={t("maxPrice")}
            placeholder={t("to")}
            value={url.max}
            onChange={(max) => onChange({ max })}
          />
        </div>
      </FilterGroup>
      <FilterGroup title={t("availability")}>
        <FilterCheckbox
          label={t("inStockOnly")}
          checked={url.stock ?? false}
          onChange={(checked) => onChange({ stock: checked || undefined })}
        />
      </FilterGroup>
    </div>
  );
}

function FilterGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-3">
      <legend className="mb-3 font-heading font-semibold">{title}</legend>
      {children}
    </fieldset>
  );
}

function SlugCheckboxes({
  options,
  value,
  onChange,
}: {
  options: Option[];
  value: string | undefined;
  onChange: (value: string | undefined) => void;
}) {
  const selected = splitSlugs(value);

  return options.map(({ slug, name }) => (
    <FilterCheckbox
      key={slug}
      label={name}
      checked={selected.includes(slug)}
      onChange={() => onChange(toggleSlug(value, slug))}
    />
  ));
}

function FilterCheckbox({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const id = useId();

  return (
    <Field orientation="horizontal">
      <Checkbox id={id} checked={checked} onCheckedChange={onChange} />
      <FieldLabel htmlFor={id} className="font-normal">
        {label}
      </FieldLabel>
    </Field>
  );
}

/** Applies when the field is left or Enter is pressed, not on every digit. */
function PriceInput({
  label,
  placeholder,
  value,
  onChange,
}: {
  label: string;
  placeholder: string;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
}) {
  const { currency } = useSettings();
  const apply = (text: string) => {
    const amount = text === "" ? undefined : Math.max(0, Math.round(Number(text)));
    if (amount !== value) onChange(amount);
  };

  return (
    <InputGroup>
      <InputGroupInput
        // Starts over when the address changes, such as when filters are cleared.
        key={value}
        type="number"
        inputMode="numeric"
        min={0}
        aria-label={label}
        placeholder={placeholder}
        defaultValue={value}
        onBlur={(event) => apply(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") apply(event.currentTarget.value);
        }}
      />
      <InputGroupAddon align="inline-end">
        <InputGroupText>{currencySymbol(currency)}</InputGroupText>
      </InputGroupAddon>
    </InputGroup>
  );
}

const currencySymbol = (currency: string) =>
  new Intl.NumberFormat(locale, { style: "currency", currency })
    .formatToParts(0)
    .find((part) => part.type === "currency")?.value ?? currency;
