import type { ReactNode } from "react";

import { formatDate } from "@/lib/i18n.ts";

import { Rating } from "./rating.tsx";

export function ReviewCard({
  reviewer,
  rating,
  comment,
  createdAt,
  children,
}: {
  reviewer: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  /** What the review is about, where the page does not say it. */
  children?: ReactNode;
}) {
  return (
    <article className="flex h-full flex-col gap-4 rounded-2xl border bg-card p-6">
      <Rating value={rating} />
      {comment ? <p className="flex-1 text-base leading-relaxed text-pretty">{comment}</p> : null}
      <p className="text-sm text-muted-foreground">
        <span className="font-medium text-foreground">{reviewer}</span>
        {" · "}
        <time dateTime={createdAt}>{formatDate(createdAt)}</time>
      </p>
      {children}
    </article>
  );
}
