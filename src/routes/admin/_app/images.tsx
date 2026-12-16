import { createFileRoute } from "@tanstack/react-router";

import { ImagesPage } from "@/features/catalog/admin/images-page.tsx";

export const Route = createFileRoute("/admin/_app/images")({ component: ImagesPage });
