import { createFileRoute } from "@tanstack/react-router";

import { WebhooksPage } from "@/features/webhooks/admin/webhooks-page.tsx";

export const Route = createFileRoute("/admin/_app/webhooks")({ component: WebhooksPage });
