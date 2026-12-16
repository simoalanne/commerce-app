import type { InferClientResponse } from "@better-rest/core";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";

import type { EntityDialogContentProps } from "@/components/entity-page.tsx";
import { FormActions } from "@/components/form-actions.tsx";
import { FormTextField } from "@/components/form-text-field.tsx";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/shadcn/field";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/shadcn/select";
import { adminApi } from "@/lib/admin-api.ts";
import { notify } from "@/lib/notify.ts";

import { WebhookSubscriptionFormSchema } from "../webhook-form.ts";
import { webhookEvents } from "./webhook-events.ts";

type WebhookFormProps = EntityDialogContentProps<
  InferClientResponse<typeof adminApi.webhooks.getById.fetch>["body"]
>;

export function WebhookForm({ entityData: webhook, onSuccess }: WebhookFormProps) {
  const create = useMutation(adminApi.webhooks.create.mutationOptions());
  const update = useMutation(adminApi.webhooks.update.mutationOptions());
  // An event outside the known ones, such as one saved earlier, stays selectable.
  const events =
    !webhook || webhookEvents.some(({ value }) => value === webhook.event)
      ? webhookEvents
      : [...webhookEvents, { value: webhook.event, label: webhook.event }];
  const form = useForm({
    resolver: zodResolver(WebhookSubscriptionFormSchema),
    defaultValues: { event: webhook?.event ?? webhookEvents[0].value, url: webhook?.url ?? "" },
  });

  const save = form.handleSubmit(async (body) => {
    try {
      if (webhook) await update.mutateAsync({ params: { id: webhook.id }, body });
      else await create.mutateAsync({ body });
      notify.success(webhook ? "Webhook updated" : "Webhook created");
      onSuccess?.();
    } catch {
      notify.error("The webhook could not be saved");
    }
  });

  return (
    <form onSubmit={(event) => void save(event)}>
      <FieldGroup>
        <Controller
          name="event"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="event">Event</FieldLabel>
              <Select
                items={events}
                value={field.value}
                onValueChange={(value) => {
                  if (value !== null) field.onChange(value);
                }}
              >
                <SelectTrigger id="event" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {events.map((item) => (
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
        <FormTextField
          name="url"
          control={form.control}
          label="Destination URL"
          placeholder="https://example.com/webhooks/order-paid"
        />
        <FormActions form={form} submitLabel={webhook ? "Save changes" : "Create webhook"} />
      </FieldGroup>
    </form>
  );
}
