import type { InferClientResponse } from "@better-rest/core";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import * as z from "zod";

import type { EntityDialogContentProps } from "@/components/entity-page.tsx";
import { FormActions } from "@/components/form-actions.tsx";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/shadcn/field";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/shadcn/select";
import { Separator } from "@/components/shadcn/separator";
import { adminApi } from "@/lib/admin-api.ts";
import { notify } from "@/lib/notify.ts";

import { ContactSubmissionStatusSchema } from "../contact-submission-status.ts";
import {
  ContactStatusBadge,
  dateTimeFormatter,
  statusLabel,
  topicLabel,
} from "./contact-labels.tsx";

type ContactSubmissionDetailsProps = EntityDialogContentProps<
  InferClientResponse<typeof adminApi.contactSubmissions.getById.fetch>["body"]
>;

const statusItems = ContactSubmissionStatusSchema.options.map((value) => ({
  value,
  label: statusLabel[value],
}));

const StatusFormSchema = z.object({ status: ContactSubmissionStatusSchema });

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="text-xs tracking-wide text-muted-foreground uppercase">{label}</div>
      <div className="text-sm font-medium break-words">{value}</div>
    </div>
  );
}

// Details are only opened for an existing submission, so there is no create mode.
export function ContactSubmissionDetails({ entityData, onSuccess }: ContactSubmissionDetailsProps) {
  return entityData ? <SubmissionDetails submission={entityData} onSuccess={onSuccess} /> : null;
}

function SubmissionDetails({
  submission,
  onSuccess,
}: {
  submission: NonNullable<ContactSubmissionDetailsProps["entityData"]>;
  onSuccess?: () => void;
}) {
  const updateStatus = useMutation(adminApi.contactSubmissions.updateStatus.mutationOptions());
  const form = useForm({
    resolver: zodResolver(StatusFormSchema),
    defaultValues: { status: submission.status },
  });

  const save = form.handleSubmit(async (body) => {
    try {
      await updateStatus.mutateAsync({ params: { id: submission.id }, body });
      notify.success("Contact submission updated");
      onSuccess?.();
    } catch {
      notify.error("The contact submission could not be updated");
    }
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 rounded-xl border bg-muted/40 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-semibold">Submission #{submission.id}</h3>
              <ContactStatusBadge status={submission.status} />
            </div>
            <p className="text-sm text-muted-foreground">
              Submitted {dateTimeFormatter.format(new Date(submission.createdAt))}
            </p>
          </div>
          <DetailField label="Topic" value={topicLabel[submission.topic]} />
        </div>

        <Separator />

        <div className="grid gap-4 sm:grid-cols-2">
          <DetailField label="Name" value={submission.name} />
          <DetailField label="Email" value={submission.email ?? "-"} />
          <DetailField label="Phone" value={submission.phone ?? "-"} />
          <DetailField
            label="Last updated"
            value={dateTimeFormatter.format(new Date(submission.updatedAt))}
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="text-sm font-medium">Message</div>
          <div className="rounded-lg border bg-background p-3 text-sm whitespace-pre-wrap">
            {submission.message}
          </div>
        </div>
      </div>

      <form onSubmit={(event) => void save(event)}>
        <FieldGroup>
          <Controller
            name="status"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="status">Status</FieldLabel>
                <Select
                  items={statusItems}
                  value={field.value}
                  onValueChange={(value) => {
                    const next = ContactSubmissionStatusSchema.safeParse(value);
                    if (next.success) field.onChange(next.data);
                  }}
                >
                  <SelectTrigger id="status" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {statusItems.map((item) => (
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
          <FormActions form={form} submitLabel="Save changes" />
        </FieldGroup>
      </form>
    </div>
  );
}
