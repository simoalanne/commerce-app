import { cn } from "@/lib/utils.ts";

/** One line of a price list; put it in a `dl`. */
export function PriceRow({
  label,
  value,
  isTotal = false,
  isNote = false,
}: {
  label: string;
  value: string;
  isTotal?: boolean;
  isNote?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-4",
        isTotal && "border-t pt-2 text-base font-semibold",
        isNote && "text-xs text-muted-foreground",
      )}
    >
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}
