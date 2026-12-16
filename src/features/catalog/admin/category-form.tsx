import type { InferClientResponse } from "@better-rest/core";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";

import type { EntityDialogContentProps } from "@/components/entity-page.tsx";
import { FormActions } from "@/components/form-actions.tsx";
import { FormTextField } from "@/components/form-text-field.tsx";
import { ImagePicker } from "@/components/image-picker.tsx";
import { NumberInput } from "@/components/number-input.tsx";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/shadcn/field";
import { adminApi } from "@/lib/admin-api.ts";
import { notify } from "@/lib/notify.ts";

import { CategoryFormSchema } from "../category-form.ts";

type CategoryFormProps = EntityDialogContentProps<
  InferClientResponse<typeof adminApi.categories.getById.fetch>["body"]
>;

export function CategoryForm({ entityData: category, onSuccess }: CategoryFormProps) {
  const create = useMutation(adminApi.categories.create.mutationOptions());
  const update = useMutation(adminApi.categories.update.mutationOptions());
  const form = useForm({
    resolver: zodResolver(CategoryFormSchema),
    defaultValues: {
      name: category?.name ?? "",
      markupPercent: category?.markupPercent ?? null,
      // Zero is no image, which the schema rejects.
      imageId: category?.imageId ?? 0,
    },
  });

  const save = form.handleSubmit(async (body) => {
    try {
      if (category) await update.mutateAsync({ params: { id: category.id }, body });
      else await create.mutateAsync({ body });
      notify.success(category ? "Category updated" : "Category created");
      onSuccess?.();
    } catch {
      notify.error("The category could not be saved");
    }
  });

  return (
    <form onSubmit={(event) => void save(event)}>
      <FieldGroup>
        <FormTextField name="name" control={form.control} label="Name" />

        <Field>
          <FieldLabel htmlFor="markupPercent">Markup</FieldLabel>
          <NumberInput
            id="markupPercent"
            name="markupPercent"
            control={form.control}
            min={0}
            step={0.1}
            endSymbol="%"
            emptyValue={null}
            placeholder="Store default"
          />
          <FieldDescription>
            The suggested markup for products of this category. Leave empty to use the store's
            default.
          </FieldDescription>
          <FieldError errors={[form.formState.errors.markupPercent]} />
        </Field>

        <Controller
          name="imageId"
          control={form.control}
          render={({ field, fieldState }) => (
            <div className="flex flex-col gap-2">
              <ImagePicker
                label="Image"
                multiple={false}
                value={field.value ? [field.value] : []}
                onChange={([imageId = 0]) => field.onChange(imageId)}
              />
              {fieldState.error ? <FieldError>Choose an image</FieldError> : null}
            </div>
          )}
        />

        <FormActions form={form} submitLabel={category ? "Save changes" : "Create category"} />
      </FieldGroup>
    </form>
  );
}
