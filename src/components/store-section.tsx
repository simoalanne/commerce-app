import type { ReactNode } from "react";

import { cn } from "@/lib/utils.ts";

/** A titled part of a store page, with an optional link beside the title. */
export function StoreSection({
  title,
  action,
  className,
  children,
  ...props
}: {
  title: string;
  action?: ReactNode;
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("flex flex-col gap-6 sm:gap-8", className)} {...props}>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
