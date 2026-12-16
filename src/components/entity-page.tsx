import {
  type QueryKey,
  type UseMutationOptions,
  type UseSuspenseQueryOptions,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import type { SortingState } from "@tanstack/react-table";
import { DownloadIcon, PencilIcon, PlusIcon, TrashIcon } from "lucide-react";
import type { ReactElement, ReactNode } from "react";
import { useState } from "react";

import {
  DataTable,
  type DataTableColumn,
  type DataTableRow,
  type DataTableInstance,
} from "@/components/data-table.tsx";
import { Button } from "@/components/shadcn/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/shadcn/dropdown-menu";
import { buildExportFilenameBase, downloadDataExport } from "@/lib/export-data.ts";

import { AsyncBoundary } from "./async-boundary.tsx";
import { DeleteEntityDialog } from "./delete-entity-dialog.tsx";
import { EntityFormDialog } from "./entity-form-dialog.tsx";

type EntityPageState =
  | { mode: "idle" }
  | { mode: "create" }
  | { mode: "edit"; id: number }
  | { mode: "delete"; target: unknown };

// The page builds the queries and this component only reads their data. Their
// raw response, error and key types are invariant in TanStack Query, so only
// `any` accepts every page's.
/* oxlint-disable typescript/no-explicit-any */
export type SuspenseOptions<TData> = UseSuspenseQueryOptions<any, any, TData, any>;
export type DeleteOptions = UseMutationOptions<any, any, { params: { id: number } }, any>;
/* oxlint-enable typescript/no-explicit-any */

export type EntityDialogContentProps<TDetail> = {
  entityData?: TDetail;
  onSuccess?: () => void;
};

type DialogContentComponent<TDetail> = (props: EntityDialogContentProps<TDetail>) => ReactNode;

type EntityPageActions = Partial<{
  create: boolean;
  edit: boolean;
  delete: boolean;
}>;

type EntityPageRowClickHelpers<TRow> = {
  openDialog: (row: TRow) => void;
};

type EntityPageProps<TRow extends { id: number }, TDetail> = {
  /** e.g. `queryUtils.x.getAll.queryOptions({ select: (r) => r.body })` */
  list: SuspenseOptions<TRow[]>;
  /** With `DialogContent`, what a row opens. Leave both out for a plain list. */
  detail?: (id: number) => SuspenseOptions<TDetail>;
  /** Without it, rows can't be deleted. */
  remove?: DeleteOptions;
  DialogContent?: DialogContentComponent<TDetail>;
  columns: (helpers: {
    edit?: (row: TRow) => void;
    delete?: (row: TRow) => void;
  }) => DataTableColumn<TRow>[];

  labels: {
    singular: string;
    plural: string;
  };

  getEntityName: (row: TRow) => string;

  /** Queries refetched with the list after a change, e.g. another entity's list. */
  invalidateOnChange?: QueryKey[];

  extraRowActions?: (row: TRow) => ReactElement;

  searchableColumnIds?: string[];

  initialSorting?: SortingState;

  transformData?: (rows: TRow[]) => TRow[];

  renderToolbar?: (table: DataTableInstance<TRow>) => ReactNode;
  onDataChanged?: () => void | Promise<void>;

  onRowClicked?: (row: DataTableRow<TRow>, helpers: EntityPageRowClickHelpers<TRow>) => void;

  rowClickOpensDialog?: boolean;

  rowDialogTitle?: string;

  actions?: EntityPageActions;
  dialogContentClassName?: string;
};

/** A table of entities with create, edit, delete and export. */
export function EntityPage<TRow extends { id: number }, TDetail>({
  list,
  detail,
  remove,
  DialogContent,
  columns,
  labels,
  getEntityName,
  invalidateOnChange = [],
  extraRowActions,
  searchableColumnIds,
  initialSorting,
  transformData,
  renderToolbar,
  onDataChanged,
  onRowClicked,
  rowClickOpensDialog,
  rowDialogTitle,
  actions,
  dialogContentClassName,
}: EntityPageProps<TRow, TDetail>) {
  const queryClient = useQueryClient();
  const { data: rowData } = useSuspenseQuery(list);
  const resolvedActions = {
    create: (actions?.create ?? true) && DialogContent !== undefined,
    edit: (actions?.edit ?? true) && detail !== undefined,
    delete: (actions?.delete ?? true) && remove !== undefined,
  };

  const [state, setState] = useState<EntityPageState>({
    mode: "idle",
  });

  const openCreate = () =>
    setState({
      mode: "create",
    });

  const openEdit = (row: TRow) =>
    setState({
      mode: "edit",
      id: row.id,
    });

  const openRowDialog = (row: TRow) => {
    openEdit(row);
  };

  const openDelete = (row: TRow) =>
    setState({
      mode: "delete",
      target: row,
    });

  const close = () =>
    setState({
      mode: "idle",
    });

  const formOpen = state.mode === "create" || state.mode === "edit";

  const editId = state.mode === "edit" ? state.id : undefined;

  const deleteTarget = state.mode === "delete" ? state.target : null;

  const visibleRows = transformData ? transformData(rowData) : rowData;
  const shouldRenderActionColumn =
    resolvedActions.edit || resolvedActions.delete || extraRowActions !== undefined;
  const shouldOpenDialogOnRowClick = rowClickOpensDialog ?? resolvedActions.edit;
  const shouldHandleRowClick = onRowClicked !== undefined || shouldOpenDialogOnRowClick;

  const actionColumn: DataTableColumn<TRow> = {
    id: "actions",

    header: "Actions",

    enableSorting: false,

    enableGlobalFilter: false,

    cell: ({ row }) => (
      <div className="flex items-center gap-1">
        {resolvedActions.edit ? (
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Edit ${labels.singular.toLowerCase()} #${row.original.id}`}
            onClick={(event) => {
              event.stopPropagation();
              openEdit(row.original);
            }}
          >
            <PencilIcon />
          </Button>
        ) : null}
        {resolvedActions.delete ? (
          <Button
            variant="ghost"
            size="icon"
            className="text-destructive"
            aria-label={`Delete ${labels.singular.toLowerCase()} #${row.original.id}`}
            onClick={(event) => {
              event.stopPropagation();
              openDelete(row.original);
            }}
          >
            <TrashIcon />
          </Button>
        ) : null}
        {extraRowActions?.(row.original)}
      </div>
    ),
  };

  const finalColumns = [
    ...columns({
      edit: resolvedActions.edit ? openEdit : undefined,
      delete: resolvedActions.delete ? openDelete : undefined,
    }),
    ...(shouldRenderActionColumn ? [actionColumn] : []),
  ];

  const handleSuccess = async () => {
    if (state.mode === "edit" && detail) {
      const { queryKey } = detail(state.id);
      await queryClient.cancelQueries({ queryKey });
      queryClient.removeQueries({ queryKey });
    }

    await Promise.all(
      [list.queryKey, ...invalidateOnChange].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    );
    await onDataChanged?.();
    close();
  };

  const renderEntityToolbar = (table: DataTableInstance<TRow>) => {
    const exportRows = table
      .getPrePaginatedRowModel()
      .rows.map((row) => row.original as Record<string, unknown>);
    const filenameBase = buildExportFilenameBase(labels.plural);

    return (
      <>
        {renderToolbar?.(table)}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant="outline" disabled={exportRows.length === 0} />}
          >
            <DownloadIcon data-icon="inline-start" />
            Export
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuGroup>
              <DropdownMenuItem
                onClick={() =>
                  downloadDataExport({
                    rows: exportRows,
                    format: "csv",
                    filenameBase,
                  })
                }
              >
                As CSV
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  downloadDataExport({
                    rows: exportRows,
                    format: "json",
                    filenameBase,
                  })
                }
              >
                As JSON
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        {resolvedActions.create ? (
          <Button onClick={openCreate}>
            <PlusIcon data-icon="inline-start" />
            {`Create ${labels.singular.toLowerCase()}`}
          </Button>
        ) : null}
      </>
    );
  };

  return (
    <>
      <DataTable
        data={visibleRows}
        columns={finalColumns}
        getRowId={(row) => String(row.id)}
        emptyMessage={`No ${labels.plural.toLowerCase()} found.`}
        onRowClicked={
          shouldHandleRowClick
            ? (row) =>
                onRowClicked
                  ? onRowClicked(row, {
                      openDialog: openRowDialog,
                    })
                  : shouldOpenDialogOnRowClick
                    ? openRowDialog(row.original)
                    : undefined
            : undefined
        }
        searchPlaceholder={`Search ${labels.plural.toLowerCase()}...`}
        searchableColumnIds={searchableColumnIds}
        initialSorting={initialSorting}
        renderToolbar={renderEntityToolbar}
      />
      {DialogContent ? (
        <EntityFormDialog
          open={formOpen}
          onOpenChange={close}
          title={
            state.mode === "create"
              ? `Create ${labels.singular.toLowerCase()}`
              : (rowDialogTitle ?? `Edit ${labels.singular.toLowerCase()}`)
          }
          contentClassName={dialogContentClassName}
        >
          {editId && detail ? (
            <DialogContentLoader
              detail={detail(editId)}
              dialogContent={DialogContent}
              onSuccess={handleSuccess}
            />
          ) : (
            <DialogContent onSuccess={handleSuccess} />
          )}
        </EntityFormDialog>
      ) : null}
      {resolvedActions.delete && remove && (
        <DeleteEntityDialog
          remove={remove}
          entityLabel={labels.singular}
          target={deleteTarget as TRow | null}
          onDeleteSuccess={handleSuccess}
          getEntityName={getEntityName}
        />
      )}
    </>
  );
}

type DialogContentLoaderProps<TDetail> = {
  detail: SuspenseOptions<TDetail>;
  onSuccess: () => void;
  dialogContent: DialogContentComponent<TDetail>;
};

const DialogContentLoader = <TDetail,>({
  detail,
  dialogContent: DialogContent,
  onSuccess,
}: DialogContentLoaderProps<TDetail>) => {
  return (
    <AsyncBoundary>
      <DialogContentLoaderContent
        detail={detail}
        dialogContent={DialogContent}
        onSuccess={onSuccess}
      />
    </AsyncBoundary>
  );
};

const DialogContentLoaderContent = <TDetail,>({
  detail,
  dialogContent: DialogContent,
  onSuccess,
}: DialogContentLoaderProps<TDetail>) => {
  const { data } = useSuspenseQuery(detail);

  return <DialogContent entityData={data} onSuccess={onSuccess} />;
};
