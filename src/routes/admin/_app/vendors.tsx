import { createFileRoute } from "@tanstack/react-router";

import { VendorsPage } from "@/features/catalog/admin/vendors-page.tsx";

export const Route = createFileRoute("/admin/_app/vendors")({ component: VendorsPage });
