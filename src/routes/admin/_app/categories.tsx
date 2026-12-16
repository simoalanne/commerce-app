import { createFileRoute } from "@tanstack/react-router";

import { CategoriesPage } from "@/features/catalog/admin/categories-page.tsx";

export const Route = createFileRoute("/admin/_app/categories")({ component: CategoriesPage });
