import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { LogOutIcon, RefreshCwIcon } from "lucide-react";
import { Fragment, type ReactNode } from "react";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/shadcn/breadcrumb";
import { Button } from "@/components/shadcn/button";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/shadcn/sidebar";
import { ADMIN_SIGN_IN_PATH } from "@/lib/admin-api.ts";
import { authClient } from "@/lib/auth-client.ts";

import { AdminSidebar } from "./admin-sidebar.tsx";

export function AdminShell({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const signOut = async () => {
    await authClient.signOut();
    await navigate({ to: ADMIN_SIGN_IN_PATH });
    queryClient.clear();
  };

  return (
    <SidebarProvider>
      <AdminSidebar variant="inset" />
      <SidebarInset className="min-w-0">
        <header className="flex h-12 shrink-0 items-center gap-2 border-b px-4 lg:px-6">
          <SidebarTrigger className="-ml-1" />
          <AdminBreadcrumb />
          <div className="ml-auto flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => void queryClient.invalidateQueries()}>
              <RefreshCwIcon data-icon="inline-start" />
              Refresh
            </Button>
            <Button variant="ghost" size="sm" onClick={() => void signOut()}>
              <LogOutIcon data-icon="inline-start" />
              Sign out
            </Button>
          </div>
        </header>
        <main className="flex flex-1 flex-col gap-4 py-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}

const toLabel = (segment: string) =>
  segment.charAt(0).toUpperCase() + segment.slice(1).replaceAll("-", " ");

function AdminBreadcrumb() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  // "/admin/customers/reviews" → Customers, Reviews
  const segments = pathname.split("/").filter(Boolean).slice(1);
  const items = segments.map((segment, index) => ({
    label: toLabel(segment),
    href: `/admin/${segments.slice(0, index + 1).join("/")}`,
  }));

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {items.length === 0 ? (
          <BreadcrumbItem>
            <BreadcrumbPage>Overview</BreadcrumbPage>
          </BreadcrumbItem>
        ) : null}
        {items.map((item, index) => (
          <Fragment key={item.href}>
            {index > 0 ? <BreadcrumbSeparator /> : null}
            <BreadcrumbItem>
              {index === items.length - 1 ? (
                <BreadcrumbPage>{item.label}</BreadcrumbPage>
              ) : (
                <BreadcrumbLink render={<Link to={item.href} />}>{item.label}</BreadcrumbLink>
              )}
            </BreadcrumbItem>
          </Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
