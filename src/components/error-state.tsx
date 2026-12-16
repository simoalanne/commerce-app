import { useQueryErrorResetBoundary } from "@tanstack/react-query";
import { type ErrorComponentProps, useRouter } from "@tanstack/react-router";
import { CircleAlertIcon } from "lucide-react";
import { useEffect } from "react";

import { Button } from "@/components/shadcn/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/shadcn/empty";

/** Shown instead of a page or part of one that failed to load. */
export function ErrorState({ reset }: Pick<ErrorComponentProps, "reset">) {
  const router = useRouter();
  const { reset: resetQueries } = useQueryErrorResetBoundary();

  // Forgets failed queries, so that trying again fetches them.
  useEffect(() => resetQueries(), [resetQueries]);

  return (
    <Empty className="min-h-96" role="alert">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <CircleAlertIcon />
        </EmptyMedia>
        <EmptyTitle>Something went wrong</EmptyTitle>
        <EmptyDescription>This could not be loaded. Trying again often helps.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button
          variant="outline"
          onClick={() => {
            reset();
            void router.invalidate();
          }}
        >
          Try again
        </Button>
      </EmptyContent>
    </Empty>
  );
}
