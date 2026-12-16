import { zodResolver } from "@hookform/resolvers/zod";
import type { ReactNode } from "react";
import { useForm } from "react-hook-form";
import type * as z from "zod";

import { FormActions } from "@/components/form-actions.tsx";
import { FormTextField } from "@/components/form-text-field.tsx";
import { FieldGroup } from "@/components/shadcn/field";

import { ImageMetadataSchema } from "../image-form.ts";

export type ImageFormValues = z.output<typeof ImageMetadataSchema>;

/** The name and alt text of an image, with room for extra fields above them. */
export function ImageForm({
  defaultValues,
  submitLabel,
  onSubmit,
  children,
}: {
  defaultValues: { name: string; alt: string };
  submitLabel: string;
  onSubmit: (values: ImageFormValues) => Promise<void>;
  children?: ReactNode;
}) {
  const form = useForm({
    resolver: zodResolver(ImageMetadataSchema),
    defaultValues,
  });

  return (
    <form onSubmit={(event) => void form.handleSubmit(onSubmit)(event)}>
      <FieldGroup>
        {children}
        <FormTextField
          name="name"
          control={form.control}
          label="Internal name"
          placeholder="e.g. Spring hero image"
        />
        <FormTextField
          name="alt"
          control={form.control}
          label="Alt text"
          placeholder="Describes the image for screen readers"
        />
        <FormActions form={form} submitLabel={submitLabel} />
      </FieldGroup>
    </form>
  );
}

/** Empty text means no value. */
export const nullIfBlank = (value: string | null | undefined) => {
  const trimmed = value?.trim() ?? "";
  return trimmed.length > 0 ? trimmed : null;
};
