import type { FieldValues, UseFormReturn } from "react-hook-form";

import { Button } from "@/components/shadcn/button";
import { Spinner } from "@/components/shadcn/spinner";

/** Reset and submit, at the end of a form. */
export function FormActions<TInput extends FieldValues, TContext, TOutput>({
  form,
  submitLabel,
}: {
  form: UseFormReturn<TInput, TContext, TOutput>;
  submitLabel: string;
}) {
  const { isSubmitting, isDirty } = form.formState;

  return (
    <div className="flex justify-end gap-2">
      <Button variant="outline" disabled={isSubmitting || !isDirty} onClick={() => form.reset()}>
        Reset
      </Button>
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? <Spinner data-icon="inline-start" /> : null}
        {submitLabel}
      </Button>
    </div>
  );
}
