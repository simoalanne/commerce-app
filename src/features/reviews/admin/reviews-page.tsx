import { useState } from "react";

import { AsyncBoundary } from "@/components/async-boundary.tsx";
import { ToggleGroup, ToggleGroupItem } from "@/components/shadcn/toggle-group";

import { ReviewList } from "./review-list.tsx";
import { type ReviewFilter, reviewFilters } from "./review-status.ts";

export function ReviewsPage() {
  const [filter, setFilter] = useState<ReviewFilter>("PENDING");

  return (
    <div className="flex flex-col gap-6 px-4 lg:px-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold">Review moderation</h1>
          <p className="text-sm text-muted-foreground">
            Approve or reject pending reviews, and revisit past decisions to correct mistakes.
          </p>
        </div>
        <ToggleGroup
          variant="outline"
          value={[filter]}
          onValueChange={(value) => {
            const next = reviewFilters.find((item) => item === value[0]);
            if (next) setFilter(next);
          }}
        >
          {reviewFilters.map((item) => (
            <ToggleGroupItem key={item} value={item}>
              {item === "ALL" ? "All" : item.charAt(0) + item.slice(1).toLowerCase()}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      <AsyncBoundary>
        <ReviewList filter={filter} />
      </AsyncBoundary>
    </div>
  );
}
