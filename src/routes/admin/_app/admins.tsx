import { createFileRoute } from "@tanstack/react-router";

import { GrantAdminPage } from "@/features/admins/admin/grant-admin-page.tsx";

export const Route = createFileRoute("/admin/_app/admins")({ component: GrantAdminPage });
