import type { InferClientResponse } from "@better-rest/core";
import { useTranslations } from "use-intl";

import { StoreSection } from "@/components/store-section.tsx";
import type { storeClient } from "@/lib/store-api.ts";

import { Rating } from "./rating.tsx";
import { ReviewCard } from "./review-card.tsx";

type Reviews = InferClientResponse<typeof storeClient.reviews.getByProduct>["body"];

export function ProductReviews({ reviews: { summary, items } }: { reviews: Reviews }) {
  const t = useTranslations("reviews");

  return (
    <StoreSection
      id="reviews"
      className="scroll-mt-24"
      title={t("title")}
      action={
        summary.reviewCount > 0 ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Rating value={summary.avgRating} />
            {t("summary", { count: summary.reviewCount })}
          </div>
        ) : null
      }
    >
      {items.length === 0 ? (
        <p className="text-muted-foreground">{t("empty")}</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((review) => (
            <li key={review.id}>
              <ReviewCard {...review} reviewer={review.reviewer.displayName ?? t("anonymous")} />
            </li>
          ))}
        </ul>
      )}
    </StoreSection>
  );
}
