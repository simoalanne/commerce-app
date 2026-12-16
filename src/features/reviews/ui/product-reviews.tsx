import type { InferClientResponse } from "@better-rest/core";
import { useTranslations } from "use-intl";

import { formatDate } from "@/lib/i18n.ts";
import type { storeClient } from "@/lib/store-api.ts";

import { Rating } from "./rating.tsx";

type Reviews = InferClientResponse<typeof storeClient.reviews.getByProduct>["body"];

export function ProductReviews({ reviews: { summary, items } }: { reviews: Reviews }) {
  const t = useTranslations("reviews");

  return (
    <section id="reviews" className="flex scroll-mt-24 flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-semibold tracking-tight">{t("title")}</h2>
        {summary.reviewCount > 0 ? (
          <>
            <Rating value={summary.avgRating} />
            <span className="text-sm text-muted-foreground">
              {t("summary", { count: summary.reviewCount })}
            </span>
          </>
        ) : null}
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {items.map((review) => (
            <li key={review.id} className="flex flex-col gap-2 rounded-xl border p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="font-medium">{review.reviewer.displayName ?? t("anonymous")}</p>
                <Rating value={review.rating} />
              </div>
              {review.comment ? <p className="text-sm">{review.comment}</p> : null}
              <time dateTime={review.createdAt} className="text-xs text-muted-foreground">
                {formatDate(review.createdAt)}
              </time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
