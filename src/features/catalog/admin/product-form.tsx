import type { InferClientResponse } from "@better-rest/core";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import * as z from "zod";

import type { EntityDialogContentProps } from "@/components/entity-page.tsx";
import { EntitySelect } from "@/components/entity-select.tsx";
import { FormActions } from "@/components/form-actions.tsx";
import { FormTextField } from "@/components/form-text-field.tsx";
import { ImagePicker } from "@/components/image-picker.tsx";
import { LazyMarkdownEditor } from "@/components/lazy-markdown-editor.tsx";
import { NumberInput } from "@/components/number-input.tsx";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/shadcn/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/shadcn/input-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/shadcn/tooltip";
import { StorefrontFields } from "@/components/storefront-fields.tsx";
import { useSettings } from "@/features/settings/use-settings.ts";
import { adminApi } from "@/lib/admin-api.ts";
import { notify } from "@/lib/notify.ts";

import { ProductFormSchema as BaseProductFormSchema } from "../product-form.ts";
import {
  defaultMarkupPercent,
  getCostPriceFromMarkup,
  getExpectedMarkupPercent,
  getMarkupPercent,
  getSalesPriceFromMarkup,
  roundPercent,
} from "./markup.ts";
import { TagMultiSelect } from "./tag-multi-select.tsx";

// Zero is no vendor, which the base schema accepts.
const ProductFormSchema = BaseProductFormSchema.extend({
  vendorId: z.int().positive("Choose a vendor"),
});

type ProductFormProps = EntityDialogContentProps<
  InferClientResponse<typeof adminApi.products.getById.fetch>["body"]
>;

const productsRoute = getRouteApi("/admin/_app/products");

const getCurrencySymbol = (currency: string) =>
  new Intl.NumberFormat("en", { style: "currency", currency })
    .formatToParts(0)
    .find((part) => part.type === "currency")?.value ?? currency;

export function ProductForm({ entityData: product, onSuccess }: ProductFormProps) {
  const queryClient = useQueryClient();
  const { currency } = useSettings();
  const currencySymbol = getCurrencySymbol(currency);
  const { vendorId: searchVendorId } = productsRoute.useSearch();
  const create = useMutation(adminApi.products.create.mutationOptions());
  const update = useMutation(adminApi.products.update.mutationOptions());
  const { data: markupDefaults } = useQuery(
    adminApi.categories.getProductMarkupDefaults.queryOptions({
      select: (response) => response.body,
    }),
  );

  const form = useForm({
    resolver: zodResolver(ProductFormSchema),
    defaultValues: {
      sku: product?.sku ?? "",
      name: product?.name ?? "",
      headline: product?.headline ?? "",
      fullDescription: product?.fullDescription ?? "",
      storefrontVisibility: product?.storefrontVisibility ?? "INACTIVE",
      isFeatured: product?.isFeatured ?? false,
      tags: product?.tags.map((link) => link.tagId) ?? [],
      costPriceCents: product?.costPriceCents ?? 0,
      salesPriceCents: product?.salesPriceCents ?? 0,
      currentStock: product?.currentStock ?? 0,
      vendorId: product?.vendorId ?? searchVendorId ?? 0,
      images: product?.images.map((link) => link.imageId) ?? [],
      categoryId: product?.categoryId ?? null,
      purchaseLimitPerOrder: product?.purchaseLimitPerOrder ?? 0,
    },
  });

  const categoryId = useWatch({ control: form.control, name: "categoryId" });
  const costPrice = useWatch({ control: form.control, name: "costPriceCents" });
  const salesPrice = useWatch({ control: form.control, name: "salesPriceCents" });
  // A markup typed by the user, until a price is edited.
  const [typedMarkup, setTypedMarkup] = useState<number | null>(null);

  const expectedMarkupPercent = markupDefaults
    ? getExpectedMarkupPercent(markupDefaults, categoryId)
    : defaultMarkupPercent;
  const noPriceYet = costPrice === 0 && salesPrice === 0;
  const markupPercent =
    typedMarkup ?? (noPriceYet ? expectedMarkupPercent : getMarkupPercent(costPrice, salesPrice));
  const isSellingBelowCost = salesPrice < costPrice;
  const isMarkupUnexpected =
    markupDefaults !== undefined &&
    roundPercent(markupPercent) !== roundPercent(expectedMarkupPercent);
  const canSuggestPrice = markupPercent > 0 && noPriceYet;

  const setPrice = (name: "costPriceCents" | "salesPriceCents", cents: number) =>
    form.setValue(name, cents, { shouldDirty: true, shouldValidate: true });

  const save = form.handleSubmit(async (body) => {
    try {
      if (product) await update.mutateAsync({ params: { id: product.id }, body });
      else await create.mutateAsync({ body });
      await queryClient.invalidateQueries({ queryKey: adminApi.tags.key() });
      notify.success(product ? "Product updated" : "Product created");
      onSuccess?.();
    } catch {
      notify.error("The product could not be saved");
    }
  });

  const vendorSelect = (
    <Controller
      name="vendorId"
      control={form.control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor="vendorId">Vendor</FieldLabel>
          {product ? (
            <Tooltip>
              <TooltipTrigger render={<span className="block w-full" />}>
                <EntitySelect
                  id="vendorId"
                  options={adminApi.vendors.getOptionsForForm.queryOptions({
                    select: (response) => response.body,
                  })}
                  value={field.value || null}
                  onChange={(vendorId) => field.onChange(vendorId ?? 0)}
                  disabled
                />
              </TooltipTrigger>
              <TooltipContent>
                The vendor cannot be changed after creation to keep orders and fulfillment
                consistent.
              </TooltipContent>
            </Tooltip>
          ) : (
            <EntitySelect
              id="vendorId"
              options={adminApi.vendors.getOptionsForForm.queryOptions({
                select: (response) => response.body,
              })}
              value={field.value || null}
              onChange={(vendorId) => field.onChange(vendorId ?? 0)}
              placeholder="Select a vendor..."
              invalid={fieldState.invalid}
            />
          )}
          <FieldError errors={[fieldState.error]} />
        </Field>
      )}
    />
  );

  return (
    <form onSubmit={(event) => void save(event)}>
      <FieldGroup>
        <FormTextField
          name="sku"
          control={form.control}
          label="SKU"
          placeholder="e.g. FARM-APPLE-001"
          disabled={product !== undefined}
          disabledReasonLabel="The SKU cannot be edited to keep data consistent."
        />

        {vendorSelect}

        <Controller
          name="categoryId"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="categoryId">Category</FieldLabel>
              <EntitySelect
                id="categoryId"
                options={adminApi.categories.getOptionsForForm.queryOptions({
                  select: (response) => response.body,
                })}
                value={field.value}
                onChange={(id) => {
                  field.onChange(id);
                  setTypedMarkup(null);
                }}
                placeholder="Select a category..."
                clearable
                invalid={fieldState.invalid}
              />
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />

        <FormTextField name="name" control={form.control} label="Name" placeholder="Product name" />
        <FormTextField
          name="headline"
          control={form.control}
          label="Headline"
          placeholder="Short product headline"
        />

        <Controller
          name="fullDescription"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel>Full description</FieldLabel>
              <LazyMarkdownEditor
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
              />
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />

        <Field>
          <FieldLabel htmlFor="costPriceCents">Cost price</FieldLabel>
          <NumberInput
            id="costPriceCents"
            name="costPriceCents"
            control={form.control}
            startSymbol={currencySymbol}
            cents
            min={0}
            step={0.01}
            onValueChange={(nextCost) => {
              if (canSuggestPrice && nextCost != null && nextCost > 0) {
                setTypedMarkup(null);
                setPrice("salesPriceCents", getSalesPriceFromMarkup(nextCost, markupPercent));
                return;
              }
              setTypedMarkup(null);
            }}
          />
          <FieldError errors={[form.formState.errors.costPriceCents]} />
        </Field>

        <Field>
          <FieldLabel htmlFor="markupPercent">Markup</FieldLabel>
          <InputGroup>
            <InputGroupInput
              id="markupPercent"
              type="number"
              inputMode="decimal"
              value={markupPercent}
              min={0}
              step={0.1}
              onChange={(event) => {
                const nextMarkup = Math.max(0, Number(event.target.value) || 0);
                setTypedMarkup(nextMarkup);
                setPrice("salesPriceCents", getSalesPriceFromMarkup(costPrice, nextMarkup));
              }}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupText>%</InputGroupText>
            </InputGroupAddon>
          </InputGroup>
          <FieldDescription>
            Changing the markup sets the sales price from the cost price.
          </FieldDescription>
          {isMarkupUnexpected ? (
            <p className="text-sm text-warning">
              {`Markup of ${roundPercent(markupPercent)}% differs from the expected ${roundPercent(expectedMarkupPercent)}%.`}
            </p>
          ) : null}
        </Field>

        <Field>
          <FieldLabel htmlFor="salesPriceCents">Sales price</FieldLabel>
          <NumberInput
            id="salesPriceCents"
            name="salesPriceCents"
            control={form.control}
            startSymbol={currencySymbol}
            cents
            min={0}
            step={0.01}
            onValueChange={(nextSales) => {
              if (canSuggestPrice && nextSales != null && nextSales > 0) {
                setTypedMarkup(null);
                setPrice("costPriceCents", getCostPriceFromMarkup(nextSales, markupPercent));
                return;
              }
              setTypedMarkup(null);
            }}
          />
          <FieldError errors={[form.formState.errors.salesPriceCents]} />
          {isSellingBelowCost ? (
            <p className="text-sm text-destructive">The sales price is below the cost price.</p>
          ) : null}
        </Field>

        <StorefrontFields control={form.control} />

        <Field>
          <FieldLabel htmlFor="currentStock">Current stock</FieldLabel>
          <NumberInput
            id="currentStock"
            name="currentStock"
            control={form.control}
            min={0}
            step={1}
            placeholder="0"
          />
          <FieldError errors={[form.formState.errors.currentStock]} />
        </Field>

        <Field>
          <FieldLabel htmlFor="purchaseLimitPerOrder">Purchase limit per order</FieldLabel>
          <NumberInput
            id="purchaseLimitPerOrder"
            name="purchaseLimitPerOrder"
            control={form.control}
            min={0}
            max={99}
            step={1}
            placeholder="0 for no limit"
          />
          <FieldError errors={[form.formState.errors.purchaseLimitPerOrder]} />
        </Field>

        <Controller
          name="tags"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="tags">Tags</FieldLabel>
              <TagMultiSelect id="tags" value={field.value} onChange={field.onChange} />
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />

        <Controller
          name="images"
          control={form.control}
          render={({ field, fieldState }) => (
            <div className="flex flex-col gap-2">
              <ImagePicker label="Product images" value={field.value} onChange={field.onChange} />
              <FieldError errors={[fieldState.error]} />
            </div>
          )}
        />

        <FormActions form={form} submitLabel={product ? "Save changes" : "Create product"} />
      </FieldGroup>
    </form>
  );
}
