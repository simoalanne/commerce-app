import { createFileRoute, Outlet } from "@tanstack/react-router";

import { AdminShell } from "@/components/admin-shell.tsx";
import { AsyncBoundary } from "@/components/async-boundary.tsx";
import { RequireAdmin } from "@/features/admins/admin/require-admin.tsx";

export const Route = createFileRoute("/admin/_app")({ component: AdminLayout });

function AdminLayout() {
  return (
    <RequireAdmin>
      <AdminShell>
        <AsyncBoundary>
          <Outlet />
        </AsyncBoundary>
      </AdminShell>
    </RequireAdmin>
  );
}
