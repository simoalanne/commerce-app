import type { InferClientResponse } from "@better-rest/core";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { CheckIcon, XIcon } from "lucide-react";

import { Badge } from "@/components/shadcn/badge";
import { Button } from "@/components/shadcn/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/shadcn/card";
import { adminApi } from "@/lib/admin-api.ts";
import { notify } from "@/lib/notify.ts";

import type { ReviewFilter } from "./review-status.ts";

type Review = InferClientResponse<typeof adminApi.reviews.getAll.fetch>["body"][number];

const kindLabel: Record<Review["kind"], string> = {
  VENDOR: "Vendor review",
  PRODUCT: "Product review",
  STORE_EXPERIENCE: "Store experience",
};

const dateFormatter = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });

function StatusBadge({ status }: { status: Review["status"] }) {
  if (status === "APPROVED") {
    return (
      <Badge variant="secondary" className="text-success">
        Approved
      </Badge>
    );
  }
  if (status === "REJECTED") return <Badge variant="destructive">Rejected</Badge>;
  return (
    <Badge variant="secondary" className="text-warning">
      Pending
    </Badge>
  );
}

export function ReviewList({ filter }: { filter: ReviewFilter }) {
  const queryClient = useQueryClient();
  const { data: reviews } = useSuspenseQuery(
    adminApi.reviews.getAll.queryOptions({
      request: filter === "ALL" ? undefined : { query: { status: filter } },
      select: (response) => response.body,
    }),
  );
  const updateStatus = useMutation(adminApi.reviews.updateStatus.mutationOptions());

  const setStatus = async (review: Review, status: "APPROVED" | "REJECTED") => {
    try {
      await updateStatus.mutateAsync({ params: { id: review.id }, body: { status } });
      notify.success(status === "APPROVED" ? "Review approved" : "Review rejected");
      await queryClient.invalidateQueries({ queryKey: adminApi.reviews.key() });
    } catch {
      notify.error("The review could not be updated");
    }
  };

  if (reviews.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>No reviews found</CardTitle>
          <CardDescription>
            There are no reviews in the {filter.toLowerCase()} view right now.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="grid gap-4">
      {reviews.map((review) => (
        <Card key={review.id}>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-col gap-1">
                <CardTitle className="text-lg">{review.targetLabel}</CardTitle>
                <CardDescription>
                  {kindLabel[review.kind]} - Submitted{" "}
                  {dateFormatter.format(new Date(review.createdAt))}
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={review.status} />
                <Badge variant="outline">{review.rating}/5</Badge>
                {review.orderId ? <Badge variant="secondary">Order #{review.orderId}</Badge> : null}
              </div>
            </div>
          </CardHeader>

          <CardContent className="flex flex-col gap-4">
            {review.comment ? (
              <p className="text-sm leading-6">{review.comment}</p>
            ) : (
              <p className="text-sm text-muted-foreground italic">No written comment.</p>
            )}
            {review.image ? (
              <div className="max-w-xs overflow-hidden rounded-lg border bg-muted">
                <img src={review.image.url} alt="" className="aspect-square w-full object-cover" />
              </div>
            ) : null}
          </CardContent>

          <CardFooter className="flex flex-wrap gap-2">
            <Button
              disabled={updateStatus.isPending || review.status === "APPROVED"}
              onClick={() => void setStatus(review, "APPROVED")}
            >
              <CheckIcon data-icon="inline-start" />
              Approve
            </Button>
            <Button
              variant="destructive"
              disabled={updateStatus.isPending || review.status === "REJECTED"}
              onClick={() => void setStatus(review, "REJECTED")}
            >
              <XIcon data-icon="inline-start" />
              Reject
            </Button>
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}
