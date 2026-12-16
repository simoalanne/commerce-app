import { createFileRoute } from "@tanstack/react-router";

import { SignInPage } from "@/features/admins/admin/sign-in-page.tsx";

export const Route = createFileRoute("/admin/sign-in")({ component: SignInPage });
