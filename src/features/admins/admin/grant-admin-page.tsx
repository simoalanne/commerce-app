import { isDefinedError } from "@better-rest/core";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import * as z from "zod";

import { FormActions } from "@/components/form-actions.tsx";
import { FormSection } from "@/components/form-section.tsx";
import { FormTextField } from "@/components/form-text-field.tsx";
import { FieldGroup } from "@/components/shadcn/field";
import { adminApi } from "@/lib/admin-api.ts";
import { notify } from "@/lib/notify.ts";

const GrantAdminSchema = z.object({ email: z.email("Enter an email address") });

export function GrantAdminPage() {
  const grant = useMutation(adminApi.admins.grantAdmin.mutationOptions());
  const form = useForm({
    resolver: zodResolver(GrantAdminSchema),
    defaultValues: { email: "" },
  });

  const save = form.handleSubmit(async (body) => {
    try {
      await grant.mutateAsync({ body });
      notify.success("Admin access granted", body.email);
      form.reset();
    } catch (error) {
      if (isDefinedError(error) && error.code === "ALREADY_ADMIN") {
        notify.error("This user is already an admin");
      } else if (isDefinedError(error) && error.code === "USER_NOT_FOUND") {
        notify.error("No user has this email address", "Users are created on the server.");
      } else {
        notify.error("Admin access could not be granted");
      }
    }
  });

  return (
    <div className="flex max-w-lg flex-col gap-4 px-4 lg:px-6">
      <FormSection
        title="Grant admin access"
        description="Give an existing user access to this admin."
      >
        <form onSubmit={(event) => void save(event)}>
          <FieldGroup>
            <p className="text-sm text-muted-foreground">
              The user must exist already. Users are created on the server with{" "}
              <code className="text-foreground">bun run grant-admin &lt;email&gt;</code>.
            </p>
            <FormTextField
              name="email"
              control={form.control}
              label="Email address"
              placeholder="user@example.com"
            />
            <FormActions form={form} submitLabel="Grant admin" />
          </FieldGroup>
        </form>
      </FormSection>
    </div>
  );
}
