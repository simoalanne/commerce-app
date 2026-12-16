import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { Controller, useForm, useWatch } from "react-hook-form";
import type * as z from "zod";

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
import { Input } from "@/components/shadcn/input";
import { Switch } from "@/components/shadcn/switch";
import { adminApi } from "@/lib/admin-api.ts";
import { notify } from "@/lib/notify.ts";
import { storeApi } from "@/lib/store-api.ts";

import { SettingsFormSchema } from "../settings-form.ts";
import { BrandingPreview } from "./branding-preview.tsx";
import { ColorField } from "./color-field.tsx";

type Settings = z.output<typeof SettingsFormSchema>;

// Seven days, where the switch starts when invitations are turned on.
const DEFAULT_INVITATION_DELAY_SECONDS = 7 * 24 * 60 * 60;

export function StoreSettingsForm({ settings }: { settings: Settings }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const update = useMutation(adminApi.settings.update.mutationOptions());
  const form = useForm({ resolver: zodResolver(SettingsFormSchema), defaultValues: settings });
  const [primaryColor, primaryForegroundColor] = useWatch({
    control: form.control,
    name: ["primaryColor", "primaryForegroundColor"],
  });
  const invitationDelay = useWatch({ control: form.control, name: "reviewInvitationDelaySeconds" });

  const save = form.handleSubmit(async (body) => {
    try {
      await update.mutateAsync({ body });
    } catch {
      notify.error("The settings could not be saved");
      return;
    }
    form.reset(body);
    notify.success("Settings saved");
    // The store's name and colors come from the settings the root route loaded. That
    // query came with the server-rendered page and has no function to refetch with
    // until it is fetched here, so fetch it explicitly before rerunning the loaders.
    await queryClient.invalidateQueries({ queryKey: storeApi.settings.get.key() });
    await Promise.all([
      queryClient.fetchQuery(storeApi.settings.get.queryOptions({ staleTime: 0 })),
      queryClient.invalidateQueries({ queryKey: adminApi.settings.key() }),
    ]);
    await router.invalidate();
  });

  return (
    <form onSubmit={(event) => void save(event)}>
      <FieldGroup>
        <FormSection title="Branding" description="How the store presents itself.">
          <FieldGroup>
            <FormTextField name="storeName" control={form.control} label="Store name" />
            <FormTextField name="tagline" control={form.control} label="Tagline" />
            <ColorField
              control={form.control}
              name="primaryColor"
              label="Primary color"
              description="Buttons and highlights. Leave on the default to keep the theme's color."
            />
            <ColorField
              control={form.control}
              name="primaryForegroundColor"
              label="Text color on primary"
              description="The text color on primary buttons. Pick one that is easy to read on the primary color."
            />
            <BrandingPreview
              primaryColor={primaryColor}
              primaryForegroundColor={primaryForegroundColor}
            />
          </FieldGroup>
        </FormSection>

        <FormSection title="Company" description="The seller on invoices and receipts.">
          <FieldGroup>
            <FormTextField name="legalName" control={form.control} label="Legal name" />
            <FormTextField name="businessId" control={form.control} label="Business ID" />
            <Controller
              name="vatId"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="vatId">VAT ID</FieldLabel>
                  <Input
                    id="vatId"
                    value={field.value ?? ""}
                    placeholder="Not VAT registered"
                    aria-invalid={fieldState.invalid}
                    onChange={(event) => field.onChange(event.target.value.trim() || null)}
                    onBlur={field.onBlur}
                  />
                  {fieldState.error ? <FieldError errors={[fieldState.error]} /> : null}
                </Field>
              )}
            />
            <FormTextField name="address" control={form.control} label="Address" textarea />
            <FormTextField name="contactEmail" control={form.control} label="Contact email" />
            <FormTextField name="contactPhone" control={form.control} label="Contact phone" />
          </FieldGroup>
        </FormSection>

        <FormSection
          title="Prices and tax"
          description="VAT applies to new orders. Changing the currency relabels prices and past orders; it does not convert them."
        >
          <FieldGroup>
            <Controller
              name="currency"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="currency">Currency</FieldLabel>
                  <Input
                    id="currency"
                    className="w-32"
                    value={field.value}
                    maxLength={3}
                    aria-invalid={fieldState.invalid}
                    onChange={(event) => field.onChange(event.target.value.toUpperCase())}
                    onBlur={field.onBlur}
                  />
                  <FieldDescription>An ISO 4217 code, such as EUR or USD.</FieldDescription>
                  {fieldState.error ? <FieldError errors={[fieldState.error]} /> : null}
                </Field>
              )}
            />
            <Field>
              <FieldLabel htmlFor="vatRate">VAT rate</FieldLabel>
              <NumberInput
                id="vatRate"
                name="vatRate"
                control={form.control}
                min={0}
                max={100}
                step={1}
                endSymbol="%"
                emptyValue={0}
              />
              <FieldDescription>The share of every price that is VAT.</FieldDescription>
              <FieldError errors={[form.formState.errors.vatRate]} />
            </Field>
            <Field>
              <FieldLabel htmlFor="defaultMarkupPercent">Default product markup</FieldLabel>
              <NumberInput
                id="defaultMarkupPercent"
                name="defaultMarkupPercent"
                control={form.control}
                min={0}
                max={1000}
                step={1}
                endSymbol="%"
                emptyValue={0}
              />
              <FieldDescription>
                The suggested markup for products whose category sets none.
              </FieldDescription>
              <FieldError errors={[form.formState.errors.defaultMarkupPercent]} />
            </Field>
          </FieldGroup>
        </FormSection>

        <FormSection title="Orders" description="Timings and notifications.">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="pendingOrderExpiryMinutes">Unpaid order expiry</FieldLabel>
              <NumberInput
                id="pendingOrderExpiryMinutes"
                name="pendingOrderExpiryMinutes"
                control={form.control}
                min={1}
                max={1440}
                step={1}
                endSymbol="minutes"
                emptyValue={1}
              />
              <FieldDescription>
                How long an unpaid order keeps its stock reserved.
              </FieldDescription>
              <FieldError errors={[form.formState.errors.pendingOrderExpiryMinutes]} />
            </Field>
            <Field>
              <FieldLabel htmlFor="orderShipDelaySeconds">Shipping delay</FieldLabel>
              <NumberInput
                id="orderShipDelaySeconds"
                name="orderShipDelaySeconds"
                control={form.control}
                min={0}
                step={1}
                endSymbol="seconds"
                emptyValue={0}
              />
              <FieldDescription>
                Paid orders count as shipped after this delay, until shipping is modeled.
              </FieldDescription>
              <FieldError errors={[form.formState.errors.orderShipDelaySeconds]} />
            </Field>

            <Controller
              name="reviewInvitationDelaySeconds"
              control={form.control}
              render={({ field }) => (
                <Field orientation="horizontal">
                  <FieldContent>
                    <FieldLabel htmlFor="sendReviewInvitations">Send review invitations</FieldLabel>
                    <FieldDescription>
                      Ask customers for a review after their order ships. Off sends none.
                    </FieldDescription>
                  </FieldContent>
                  <Switch
                    id="sendReviewInvitations"
                    checked={field.value !== null}
                    onCheckedChange={(checked) =>
                      field.onChange(checked ? DEFAULT_INVITATION_DELAY_SECONDS : null)
                    }
                  />
                </Field>
              )}
            />
            {invitationDelay !== null ? (
              <Field>
                <FieldLabel htmlFor="reviewInvitationDelaySeconds">
                  Review invitation delay
                </FieldLabel>
                <NumberInput
                  id="reviewInvitationDelaySeconds"
                  name="reviewInvitationDelaySeconds"
                  control={form.control}
                  min={0}
                  step={1}
                  endSymbol="seconds"
                  emptyValue={0}
                />
                <FieldDescription>
                  How long after an order ships the invitation goes out.
                </FieldDescription>
                <FieldError errors={[form.formState.errors.reviewInvitationDelaySeconds]} />
              </Field>
            ) : null}

            <Controller
              name="notifyNewOrders"
              control={form.control}
              render={({ field }) => (
                <Field orientation="horizontal">
                  <FieldContent>
                    <FieldLabel htmlFor="notifyNewOrders">Email me about new orders</FieldLabel>
                    <FieldDescription>
                      Sends a notification to the contact email when an order is paid.
                    </FieldDescription>
                  </FieldContent>
                  <Switch
                    id="notifyNewOrders"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </Field>
              )}
            />
          </FieldGroup>
        </FormSection>

        <FormActions form={form} submitLabel="Save settings" />
      </FieldGroup>
    </form>
  );
}
