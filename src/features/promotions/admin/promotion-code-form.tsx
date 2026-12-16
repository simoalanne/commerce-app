import type { InferClientResponse } from "@better-rest/core";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Controller, useForm, useWatch } from "react-hook-form";

import type { EntityDialogContentProps } from "@/components/entity-page.tsx";
import { FormActions } from "@/components/form-actions.tsx";
import { FormSection } from "@/components/form-section.tsx";
import { FormTextField } from "@/components/form-text-field.tsx";
import { NumberInput } from "@/components/number-input.tsx";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/shadcn/field";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/shadcn/select";
import { Switch } from "@/components/shadcn/switch";
import { useSettings } from "@/features/settings/use-settings.ts";
import { adminApi } from "@/lib/admin-api.ts";
import { notify } from "@/lib/notify.ts";

import { PromotionCodeFormSchema } from "../promotion-code-form.ts";
import { PromotionDateField } from "./promotion-date-field.tsx";

type PromotionCodeFormProps = EntityDialogContentProps<
  InferClientResponse<typeof adminApi.promotionCodes.getById.fetch>["body"]
>;

const discountTypeItems = [
  { value: "PERCENT", label: "Percent" },
  { value: "FIXED", label: "Fixed amount" },
];

const dateFormatter = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });

export function PromotionCodeForm({
  entityData: promotionCode,
  onSuccess,
}: PromotionCodeFormProps) {
  const { currency } = useSettings();
  const create = useMutation(adminApi.promotionCodes.create.mutationOptions());
  const update = useMutation(adminApi.promotionCodes.update.mutationOptions());
  const form = useForm({
    resolver: zodResolver(PromotionCodeFormSchema),
    defaultValues: {
      code: promotionCode?.code ?? "",
      isActive: promotionCode?.isActive ?? true,
      validFrom: promotionCode?.validFrom ?? null,
      validUntil: promotionCode?.validUntil ?? null,
      minimumItemsValueCents: promotionCode?.minimumItemsValueCents ?? null,
      discountType: promotionCode?.discountType ?? "PERCENT",
      discountValue: promotionCode?.discountValue ?? 0,
      usageLimit: promotionCode?.usageLimit ?? null,
    },
  });
  const isPercent = useWatch({ control: form.control, name: "discountType" }) === "PERCENT";

  const save = form.handleSubmit(async (body) => {
    try {
      if (promotionCode) await update.mutateAsync({ params: { id: promotionCode.id }, body });
      else await create.mutateAsync({ body });
      notify.success(promotionCode ? "Promotion code updated" : "Promotion code created");
      onSuccess?.();
    } catch {
      notify.error("The promotion code could not be saved", "The code may already exist.");
    }
  });

  return (
    <form onSubmit={(event) => void save(event)}>
      <FieldGroup>
        <FormSection
          title="Basics"
          description="Create a code and decide whether it can be used right away."
        >
          <FieldGroup>
            <FormTextField name="code" control={form.control} label="Code" placeholder="SUMMER10" />
            <FieldDescription>
              The code customers enter at checkout. Codes are stored in upper case and matched
              without regard to case.
            </FieldDescription>
            <Controller
              name="isActive"
              control={form.control}
              render={({ field }) => (
                <Field orientation="horizontal">
                  <FieldContent>
                    <FieldLabel htmlFor="isActive">Active</FieldLabel>
                    <FieldDescription>
                      Inactive codes stay in the system but cannot be applied.
                    </FieldDescription>
                  </FieldContent>
                  <Switch id="isActive" checked={field.value} onCheckedChange={field.onChange} />
                </Field>
              )}
            />
          </FieldGroup>
        </FormSection>

        <FormSection
          title="Discount rules"
          description="Define what the code discounts and when it is available."
        >
          <FieldGroup>
            <Controller
              name="discountType"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="discountType">Discount type</FieldLabel>
                  <Select
                    items={discountTypeItems}
                    value={field.value}
                    onValueChange={(value) => {
                      if (value === "PERCENT" || value === "FIXED") field.onChange(value);
                    }}
                  >
                    <SelectTrigger id="discountType" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {discountTypeItems.map((item) => (
                          <SelectItem key={item.value} value={item.value}>
                            {item.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  {fieldState.error ? <FieldError errors={[fieldState.error]} /> : null}
                </Field>
              )}
            />

            <Field>
              <FieldLabel htmlFor="discountValue">Discount value</FieldLabel>
              <NumberInput
                // A new instance per type, so the input does not carry over the other unit.
                key={isPercent ? "percent" : "fixed"}
                id="discountValue"
                name="discountValue"
                control={form.control}
                min={0}
                step={isPercent ? 1 : 0.01}
                cents={!isPercent}
                endSymbol={isPercent ? "%" : currency}
              />
              <FieldError errors={[form.formState.errors.discountValue]} />
            </Field>

            <Field>
              <FieldLabel htmlFor="minimumItemsValueCents">Minimum items subtotal</FieldLabel>
              <NumberInput
                id="minimumItemsValueCents"
                name="minimumItemsValueCents"
                control={form.control}
                min={0}
                step={0.01}
                cents
                endSymbol={currency}
                emptyValue={null}
                placeholder="No minimum"
              />
              <FieldDescription>Leave empty for no minimum.</FieldDescription>
              <FieldError errors={[form.formState.errors.minimumItemsValueCents]} />
            </Field>

            <PromotionDateField
              control={form.control}
              name="validFrom"
              label="Valid from"
              description="The code cannot be applied before this day. Leave empty for immediate availability."
              boundary="start"
            />
            <PromotionDateField
              control={form.control}
              name="validUntil"
              label="Valid until"
              description="The code cannot be applied after this day. Leave empty for no expiration."
              boundary="end"
            />

            <Field>
              <FieldLabel htmlFor="usageLimit">Usage limit</FieldLabel>
              <NumberInput
                id="usageLimit"
                name="usageLimit"
                control={form.control}
                min={1}
                step={1}
                emptyValue={null}
                placeholder="Unlimited"
              />
              <FieldDescription>Leave empty for unlimited uses.</FieldDescription>
              <FieldError errors={[form.formState.errors.usageLimit]} />
            </Field>
          </FieldGroup>
        </FormSection>

        {promotionCode ? (
          <FormSection title="Usage" description="Read-only information about the code's history.">
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
              <dt className="text-muted-foreground">Times used</dt>
              <dd className="font-medium">{promotionCode.timesUsed}</dd>
              <dt className="text-muted-foreground">Created</dt>
              <dd className="font-medium">
                {dateFormatter.format(new Date(promotionCode.createdAt))}
              </dd>
              <dt className="text-muted-foreground">Updated</dt>
              <dd className="font-medium">
                {dateFormatter.format(new Date(promotionCode.updatedAt))}
              </dd>
            </dl>
          </FormSection>
        ) : null}

        <FormActions
          form={form}
          submitLabel={promotionCode ? "Save changes" : "Create promotion code"}
        />
      </FieldGroup>
    </form>
  );
}
