import { Badge } from "@/components/shadcn/badge";

export const formatDateTime = (date: string) =>
  new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(date));

export const formatJson = (value: unknown, indent?: number) =>
  value == null ? "-" : JSON.stringify(value, null, indent);

export function StatusBadge({ status }: { status: number }) {
  return status < 400 ? (
    <Badge variant="secondary" className="text-success">
      {status}
    </Badge>
  ) : (
    <Badge variant="destructive">{status}</Badge>
  );
}
