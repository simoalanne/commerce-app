import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import * as z from "zod";

import { Button } from "@/components/shadcn/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/shadcn/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/shadcn/field";
import { Input } from "@/components/shadcn/input";
import { Spinner } from "@/components/shadcn/spinner";
import { useSettings } from "@/features/settings/use-settings.ts";
import { adminApi } from "@/lib/admin-api.ts";
import { authClient } from "@/lib/auth-client.ts";

const SignInSchema = z.object({
  email: z.email("Enter your email address"),
  password: z.string().min(1, "Enter your password"),
});

export function SignInPage() {
  const settings = useSettings();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const form = useForm({
    resolver: zodResolver(SignInSchema),
    defaultValues: { email: "", password: "" },
  });
  const { errors, isSubmitting } = form.formState;

  const signIn = form.handleSubmit(async (credentials) => {
    const { error } = await authClient.signIn.email(credentials);
    if (error) {
      form.setError("root", {
        message:
          error.status === 429
            ? "Too many attempts. Wait a moment and try again."
            : "Wrong email or password.",
      });
      return;
    }

    // Signing in is not enough: the user also has to be an admin.
    try {
      await queryClient.fetchQuery(
        adminApi.admins.getSession.queryOptions({ staleTime: 0, retry: false }),
      );
    } catch {
      await authClient.signOut();
      form.setError("root", { message: "This account has no access to the admin." });
      return;
    }
    await navigate({ to: "/admin" });
  });

  return (
    <main className="flex min-h-svh items-center justify-center bg-muted/50 p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>{settings.storeName} admin</CardTitle>
          <CardDescription>Sign in to manage the store.</CardDescription>
        </CardHeader>
        <CardContent>
          <form id="sign-in" onSubmit={(event) => void signIn(event)} noValidate>
            <FieldGroup>
              <Field data-invalid={errors.email !== undefined}>
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input
                  id="email"
                  type="email"
                  autoComplete="username"
                  aria-invalid={errors.email !== undefined}
                  {...form.register("email")}
                />
                <FieldError errors={[errors.email]} />
              </Field>
              <Field data-invalid={errors.password !== undefined}>
                <FieldLabel htmlFor="password">Password</FieldLabel>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  aria-invalid={errors.password !== undefined}
                  {...form.register("password")}
                />
                <FieldError errors={[errors.password]} />
              </Field>
              <FieldError errors={[errors.root]} />
            </FieldGroup>
          </form>
        </CardContent>
        <CardFooter>
          <Button type="submit" form="sign-in" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? <Spinner data-icon="inline-start" /> : null}
            Sign in
          </Button>
        </CardFooter>
      </Card>
    </main>
  );
}
