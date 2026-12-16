import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";

import { FormActions } from "@/components/form-actions.tsx";
import { FormTextField } from "@/components/form-text-field.tsx";
import { LazyMarkdownEditor } from "@/components/lazy-markdown-editor.tsx";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/shadcn/field";
import { adminApi } from "@/lib/admin-api.ts";
import { notify } from "@/lib/notify.ts";

import { LegalDocumentUpsertSchema } from "../legal-document-form.ts";
import type { LegalDocumentKey } from "./legal-documents.ts";

const LegalDocumentEditorSchema = LegalDocumentUpsertSchema.omit({ key: true });

/** The form of one legal document. Saving it creates the document if it does not exist. */
export function LegalDocumentForm({
  documentKey,
  title,
  onSuccess,
}: {
  documentKey: LegalDocumentKey;
  title: string;
  onSuccess: () => void;
}) {
  const queryClient = useQueryClient();
  const { data: document } = useSuspenseQuery(
    adminApi.legalDocuments.get.queryOptions({
      request: { query: { key: documentKey } },
      select: (response) => response.body,
    }),
  );
  const upsert = useMutation(adminApi.legalDocuments.upsert.mutationOptions());
  const form = useForm({
    resolver: zodResolver(LegalDocumentEditorSchema),
    defaultValues: { title: document?.title ?? "", content: document?.content ?? "" },
  });

  const save = form.handleSubmit(async (values) => {
    try {
      await upsert.mutateAsync({ body: { key: documentKey, ...values } });
      await queryClient.invalidateQueries({ queryKey: adminApi.legalDocuments.key() });
      notify.success(`${title} saved`);
      onSuccess();
    } catch {
      notify.error(`${title} could not be saved`);
    }
  });

  return (
    <form onSubmit={(event) => void save(event)}>
      <FieldGroup>
        <FormTextField
          name="title"
          control={form.control}
          label="Title"
          placeholder="Document title"
        />
        <Controller
          name="content"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel>Content</FieldLabel>
              <LazyMarkdownEditor
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
              />
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />
        <FormActions form={form} submitLabel="Save changes" />
      </FieldGroup>
    </form>
  );
}
