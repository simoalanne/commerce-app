import type { InferClientResponse } from "@better-rest/core";
import { useSuspenseQuery } from "@tanstack/react-query";
import { RefreshCwIcon } from "lucide-react";
import { useState } from "react";

import { DataTable, type DataTableColumn } from "@/components/data-table.tsx";
import { Button } from "@/components/shadcn/button";
import { adminApi } from "@/lib/admin-api.ts";

import { ActionLogDetailsDialog } from "./action-log-details-dialog.tsx";
import { formatDateTime, formatJson, StatusBadge } from "./action-log-format.tsx";

export type ActionLogEntry = InferClientResponse<
  typeof adminApi.adminActionLogs.getAll.fetch
>["body"][number];

const columns: DataTableColumn<ActionLogEntry>[] = [
  {
    accessorKey: "createdAt",
    header: "Created",
    cell: ({ row }) => (
      <span className="whitespace-nowrap">{formatDateTime(row.original.createdAt)}</span>
    ),
  },
  {
    accessorKey: "adminEmail",
    header: "Admin",
    cell: ({ row }) => (
      <span className="block max-w-xs truncate font-medium">{row.original.adminEmail ?? "-"}</span>
    ),
  },
  {
    accessorKey: "route",
    header: "Route",
    cell: ({ row }) => <code className="text-xs whitespace-nowrap">{row.original.route}</code>,
  },
  {
    id: "params",
    header: "Params",
    accessorFn: (row) => formatJson(row.params),
    cell: ({ row }) => (
      <code className="block max-w-48 truncate text-xs text-muted-foreground">
        {formatJson(row.original.params)}
      </code>
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
];

export function ActionLogPage() {
  const logsQuery = useSuspenseQuery(
    adminApi.adminActionLogs.getAll.queryOptions({ select: (response) => response.body }),
  );
  const logs = logsQuery.data;
  const [selected, setSelected] = useState<ActionLogEntry | null>(null);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 px-4 sm:flex-row sm:items-end sm:justify-between lg:px-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold">Action log</h1>
          <p className="text-sm text-muted-foreground">
            Showing the latest {logs.length} admin actions.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => void logsQuery.refetch()}
          disabled={logsQuery.isFetching}
        >
          <RefreshCwIcon
            data-icon="inline-start"
            className={logsQuery.isFetching ? "animate-spin" : undefined}
          />
          Refresh
        </Button>
      </div>

      <DataTable
        data={logs}
        columns={columns}
        getRowId={(log) => String(log.id)}
        searchPlaceholder="Search admin actions..."
        searchableColumnIds={["adminEmail", "route", "params"]}
        emptyMessage="No admin actions logged."
        initialSorting={[{ id: "createdAt", desc: true }]}
        initialPageSize={25}
        pageSizeOptions={[25, 50, 100]}
        onRowClicked={(row) => setSelected(row.original)}
      />

      <ActionLogDetailsDialog log={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
