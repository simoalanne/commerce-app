import { createFileRoute } from "@tanstack/react-router";

import { SettingsPage } from "@/features/settings/admin/settings-page.tsx";

export const Route = createFileRoute("/admin/_app/settings")({ component: SettingsPage });
