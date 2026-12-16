import { Badge } from "@/components/shadcn/badge";

export type ContactStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED";

export const topicLabel: Record<"CONTACT" | "VENDOR_APPLICATION", string> = {
  CONTACT: "Contact",
  VENDOR_APPLICATION: "Vendor application",
};

export const statusLabel: Record<ContactStatus, string> = {
  OPEN: "Open",
  IN_PROGRESS: "In progress",
  RESOLVED: "Resolved",
};

const statusClassName: Record<ContactStatus, string> = {
  OPEN: "text-warning",
  IN_PROGRESS: "text-foreground",
  RESOLVED: "text-success",
};

export function ContactStatusBadge({ status }: { status: ContactStatus }) {
  return (
    <Badge variant="outline" className={statusClassName[status]}>
      {statusLabel[status]}
    </Badge>
  );
}

export const dateTimeFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
});
