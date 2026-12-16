import { StarIcon } from "lucide-react";
import { useTranslations } from "use-intl";

import { cn } from "@/lib/utils.ts";

/** Stars of a rating from 1 to 5, read out as one sentence. */
export function Rating({ value, count }: { value: number; count?: number }) {
  const t = useTranslations("reviews");

  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
      <span className="flex" role="img" aria-label={t("rating", { rating: value })}>
        {[1, 2, 3, 4, 5].map((star) => (
          <StarIcon
            key={star}
            className={cn(
              "size-3.5",
              star <= Math.round(value) ? "fill-rating text-rating" : "text-border",
            )}
          />
        ))}
      </span>
      {count === undefined ? null : <span>({count})</span>}
    </span>
  );
}
