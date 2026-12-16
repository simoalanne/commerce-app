import { EntityPage } from "@/components/entity-page.tsx";
import { adminApi } from "@/lib/admin-api.ts";

import { WebhookForm } from "./webhook-form.tsx";

export function WebhooksPage() {
  return (
    <EntityPage
      list={adminApi.webhooks.getAll.queryOptions({ select: (response) => response.body })}
      detail={(id) =>
        adminApi.webhooks.getById.queryOptions({
          request: { params: { id } },
          select: (response) => response.body,
        })
      }
      remove={adminApi.webhooks.delete.mutationOptions()}
      DialogContent={WebhookForm}
      labels={{ singular: "Webhook", plural: "Webhooks" }}
      getEntityName={(webhook) => `${webhook.event} (${webhook.url})`}
      searchableColumnIds={["event", "url"]}
      initialSorting={[{ id: "id", desc: false }]}
      invalidateOnChange={[adminApi.webhooks.getOptionsForForm.key()]}
      columns={() => [
        {
          accessorKey: "id",
          header: "ID",
          cell: ({ row }) => <span className="font-medium">#{row.original.id}</span>,
        },
        { accessorKey: "event", header: "Event" },
        {
          accessorKey: "url",
          header: "Destination URL",
          cell: ({ row }) => (
            <span className="block max-w-lg truncate text-sm">{row.original.url}</span>
          ),
        },
      ]}
    />
  );
}
