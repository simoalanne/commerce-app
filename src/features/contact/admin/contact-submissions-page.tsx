import { useState } from "react";

import { EntityPage } from "@/components/entity-page.tsx";
import { Button } from "@/components/shadcn/button";
import { adminApi } from "@/lib/admin-api.ts";

import { ContactStatusBadge, dateTimeFormatter, topicLabel } from "./contact-labels.tsx";
import { ContactSubmissionDetails } from "./contact-submission-details.tsx";

export function ContactSubmissionsPage() {
  const [showResolved, setShowResolved] = useState(false);

  return (
    <EntityPage
      list={adminApi.contactSubmissions.getAll.queryOptions({
        select: (response) => response.body,
      })}
      detail={(id) =>
        adminApi.contactSubmissions.getById.queryOptions({
          request: { params: { id } },
          select: (response) => response.body,
        })
      }
      DialogContent={ContactSubmissionDetails}
      labels={{ singular: "Contact submission", plural: "Contact submissions" }}
      getEntityName={(row) => row.name}
      searchableColumnIds={["id", "topic", "name", "email", "phone", "message", "status"]}
      initialSorting={[{ id: "createdAt", desc: true }]}
      rowDialogTitle="Contact submission"
      actions={{ create: false, edit: true, delete: false }}
      transformData={(rows) =>
        showResolved ? rows : rows.filter((row) => row.status !== "RESOLVED")
      }
      renderToolbar={() => (
        <Button variant="outline" onClick={() => setShowResolved((current) => !current)}>
          {showResolved ? "Hide resolved" : "Show resolved"}
        </Button>
      )}
      columns={() => [
        {
          accessorKey: "id",
          header: "ID",
          cell: ({ row }) => <span className="font-medium">#{row.original.id}</span>,
        },
        {
          accessorKey: "topic",
          header: "Topic",
          cell: ({ row }) => topicLabel[row.original.topic],
        },
        { accessorKey: "name", header: "Name" },
        {
          accessorKey: "email",
          header: "Email",
          cell: ({ row }) => row.original.email ?? "-",
        },
        {
          accessorKey: "phone",
          header: "Phone",
          cell: ({ row }) => row.original.phone ?? "-",
        },
        {
          accessorKey: "status",
          header: "Status",
          cell: ({ row }) => <ContactStatusBadge status={row.original.status} />,
        },
        {
          id: "createdAt",
          accessorFn: (row) => row.createdAt,
          header: "Submitted",
          cell: ({ row }) => dateTimeFormatter.format(new Date(row.original.createdAt)),
        },
      ]}
    />
  );
}
