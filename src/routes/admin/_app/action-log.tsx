import { createFileRoute } from "@tanstack/react-router";

import { ActionLogPage } from "@/features/admin-log/admin/action-log-page.tsx";

export const Route = createFileRoute("/admin/_app/action-log")({ component: ActionLogPage });
