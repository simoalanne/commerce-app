import { createFileRoute } from "@tanstack/react-router";

import { PromotionCodesPage } from "@/features/promotions/admin/promotion-codes-page.tsx";

export const Route = createFileRoute("/admin/_app/promotion-codes")({
  component: PromotionCodesPage,
});
