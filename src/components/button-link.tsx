import { createLink } from "@tanstack/react-router";
import type { VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { buttonVariants } from "@/components/shadcn/button";
import { cn } from "@/lib/utils.ts";

/**
 * A link that looks like a button. `Button` with `render={<Link />}` would
 * announce it as a button to assistive technology.
 */
export const ButtonLink = createLink(function ButtonAnchor({
  variant,
  size,
  className,
  children,
  ...props
}: ComponentProps<"a"> & VariantProps<typeof buttonVariants>) {
  return (
    <a data-slot="button" className={cn(buttonVariants({ variant, size }), className)} {...props}>
      {children}
    </a>
  );
});
