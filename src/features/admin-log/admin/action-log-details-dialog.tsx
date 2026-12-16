import type { ReactNode } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/shadcn/dialog";

import { formatDateTime, formatJson, StatusBadge } from "./action-log-format.tsx";
import type { ActionLogEntry } from "./action-log-page.tsx";

function LogDetail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="text-sm font-medium">{label}</div>
      <div className="text-sm text-muted-foreground">{children}</div>
    </div>
  );
}

const payloads = [
  { key: "params", label: "Params" },
  { key: "body", label: "Body" },
  { key: "result", label: "Result" },
] as const;

export function ActionLogDetailsDialog({
  log,
  onClose,
}: {
  log: ActionLogEntry | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={log !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-5/6 overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Admin action</DialogTitle>
          <DialogDescription>
            What an admin changed, and what the server answered.
          </DialogDescription>
        </DialogHeader>
        {log ? (
          <div className="flex flex-col gap-4">
            <LogDetail label="Created">{formatDateTime(log.createdAt)}</LogDetail>
            <LogDetail label="Admin">{log.adminEmail ?? "-"}</LogDetail>
            <LogDetail label="Route">
              <code className="text-sm">{log.route}</code>
            </LogDetail>
            <LogDetail label="Status">
              <StatusBadge status={log.status} />
            </LogDetail>
            {payloads.map(({ key, label }) => (
              <LogDetail key={key} label={label}>
                <pre className="max-h-64 overflow-auto rounded-md bg-muted p-3 text-xs break-words whitespace-pre-wrap">
                  {formatJson(log[key], 2)}
                </pre>
              </LogDetail>
            ))}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
