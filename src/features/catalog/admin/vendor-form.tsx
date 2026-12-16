import type { InferClientResponse } from "@better-rest/core";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import * as z from "zod";

import type { EntityDialogContentProps } from "@/components/entity-page.tsx";
import { FormActions } from "@/components/form-actions.tsx";
import { FormTextField } from "@/components/form-text-field.tsx";
import { ImagePicker } from "@/components/image-picker.tsx";
import { LazyMarkdownEditor } from "@/components/lazy-markdown-editor.tsx";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/shadcn/field";
import { StorefrontFields } from "@/components/storefront-fields.tsx";
import { TagEditor } from "@/components/tag-editor.tsx";
import { adminApi } from "@/lib/admin-api.ts";
import { notify } from "@/lib/notify.ts";

import { VendorFormSchema as BaseVendorFormSchema } from "../vendor-form.ts";

const VendorFormSchema = BaseVendorFormSchema.extend({
  tags: z.array(z.string().min(1)).min(1, "Add at least one tag"),
});

type VendorFormProps = EntityDialogContentProps<
  InferClientResponse<typeof adminApi.vendors.getById.fetch>["body"]
>;

export function VendorForm({ entityData: vendor, onSuccess }: VendorFormProps) {
  const create = useMutation(adminApi.vendors.create.mutationOptions());
  const update = useMutation(adminApi.vendors.update.mutationOptions());
  const form = useForm({
    resolver: zodResolver(VendorFormSchema),
    defaultValues: {
      name: vendor?.name ?? "",
      slogan: vendor?.slogan ?? "",
      story: vendor?.story ?? "",
      storefrontVisibility: vendor?.storefrontVisibility ?? "INACTIVE",
      isFeatured: vendor?.isFeatured ?? false,
      tags: vendor?.tags ?? [],
      images: vendor?.images.map((link) => link.imageId) ?? [],
    },
  });

  const save = form.handleSubmit(async (body) => {
    try {
      if (vendor) await update.mutateAsync({ params: { id: vendor.id }, body });
      else await create.mutateAsync({ body });
      notify.success(vendor ? "Vendor updated" : "Vendor created");
      onSuccess?.();
    } catch {
      notify.error("The vendor could not be saved");
    }
  });

  return (
    <form onSubmit={(event) => void save(event)}>
      <FieldGroup>
        <FormTextField name="name" control={form.control} label="Name" placeholder="Vendor name" />
        <FormTextField
          name="slogan"
          control={form.control}
          label="Slogan"
          placeholder="Short vendor slogan"
        />

        <StorefrontFields control={form.control} />

        <Controller
          name="story"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel>Story</FieldLabel>
              <LazyMarkdownEditor
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
              />
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />

        <Controller
          name="tags"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="tags">Tags</FieldLabel>
              <TagEditor
                id="tags"
                value={field.value}
                onChange={field.onChange}
                placeholder="Add tags, press Enter to confirm"
              />
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />

        <Controller
          name="images"
          control={form.control}
          render={({ field }) => (
            <ImagePicker label="Vendor images" value={field.value} onChange={field.onChange} />
          )}
        />

        <FormActions form={form} submitLabel={vendor ? "Save changes" : "Create vendor"} />
      </FieldGroup>
    </form>
  );
}
