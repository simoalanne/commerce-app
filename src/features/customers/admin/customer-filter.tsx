import { Link } from "@tanstack/react-router";
import { XIcon } from "lucide-react";

import { Badge } from "@/components/shadcn/badge";
import { buttonVariants } from "@/components/shadcn/button";

/** Shows whose rows are listed and lets the admin remove the filter. */
export function CustomerFilter({
  customerId,
  customerName,
  to,
}: {
  customerId: number;
  customerName?: string;
  to: "/admin/orders" | "/admin/customers";
}) {
  return (
    <Badge variant="secondary" className="h-8 gap-2 pr-1 pl-3 text-sm">
      <span>Customer: {customerName ?? `#${customerId}`}</span>
      <Link
        to={to}
        aria-label="Remove customer filter"
        className={buttonVariants({ variant: "ghost", size: "icon-xs" })}
      >
        <XIcon />
      </Link>
    </Badge>
  );
}
