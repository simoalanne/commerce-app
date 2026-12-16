import { createFileRoute } from "@tanstack/react-router";

import { ReviewsPage } from "@/features/reviews/admin/reviews-page.tsx";

export const Route = createFileRoute("/admin/_app/customers/reviews")({
  component: ReviewsPage,
});
