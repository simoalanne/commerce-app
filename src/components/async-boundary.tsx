import { CatchBoundary, useRouterState } from "@tanstack/react-router";
import { type ReactNode, Suspense } from "react";

import { Spinner } from "@/components/shadcn/spinner";

import { ErrorState } from "./error-state.tsx";

/** Shows loading and error states of suspending queries in `children`. */
export function AsyncBoundary({
  children,
  loadingFallback = <LoadingState />,
  errorFallback,
}: {
  children: ReactNode;
  loadingFallback?: ReactNode;
  errorFallback?: ReactNode;
}) {
  const locationKey = useRouterState({ select: (state) => state.location.href });

  return (
    <CatchBoundary
      getResetKey={() => locationKey}
      errorComponent={({ reset }) => errorFallback ?? <ErrorState reset={reset} />}
    >
      <Suspense fallback={loadingFallback}>{children}</Suspense>
    </CatchBoundary>
  );
}

function LoadingState() {
  return (
    <div className="flex min-h-48 items-center justify-center text-muted-foreground">
      <Spinner className="size-5" />
    </div>
  );
}
