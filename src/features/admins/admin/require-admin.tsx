import { isDefinedError } from "@better-rest/core";
import { useQuery } from "@tanstack/react-query";
import { Navigate } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { ErrorState } from "@/components/error-state.tsx";
import { Spinner } from "@/components/shadcn/spinner";
import { ADMIN_SIGN_IN_PATH, adminApi } from "@/lib/admin-api.ts";

/**
 * Shows the admin only to admins. This is for the visitor's convenience: the
 * API checks every request itself.
 */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const session = useQuery(adminApi.admins.getSession.queryOptions({ retry: false }));

  if (session.isSuccess) return children;
  if (session.isPending) {
    return (
      <div className="flex min-h-svh items-center justify-center text-muted-foreground">
        <Spinner className="size-5" />
      </div>
    );
  }
  if (isDefinedError(session.error)) return <Navigate to={ADMIN_SIGN_IN_PATH} replace />;
  return <ErrorState reset={() => void session.refetch()} />;
}
