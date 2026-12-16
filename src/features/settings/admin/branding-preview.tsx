import { useLayoutEffect, useRef } from "react";

import { Button } from "@/components/shadcn/button";

/** A button painted with the chosen colors, or with the theme's where a color is not set. */
export function BrandingPreview({
  primaryColor,
  primaryForegroundColor,
}: {
  primaryColor: string | null;
  primaryForegroundColor: string | null;
}) {
  const ref = useRef<HTMLDivElement>(null);

  // Custom properties are not part of React's style typing, so they are set on the element.
  useLayoutEffect(() => {
    const style = ref.current?.style;
    if (!style) return;
    for (const [property, color] of [
      ["--primary", primaryColor],
      ["--primary-foreground", primaryForegroundColor],
    ] as const) {
      if (color) style.setProperty(property, color);
      else style.removeProperty(property);
    }
  }, [primaryColor, primaryForegroundColor]);

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium">Preview</span>
      <div ref={ref} className="flex items-center gap-2 rounded-lg border bg-background p-4">
        <Button type="button">Add to cart</Button>
        <Button type="button" variant="outline">
          Details
        </Button>
      </div>
    </div>
  );
}
