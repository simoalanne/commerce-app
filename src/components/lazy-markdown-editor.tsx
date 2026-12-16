import { type ComponentProps, lazy, Suspense } from "react";

import { Skeleton } from "@/components/shadcn/skeleton";

// The editor is big, so it loads when a form first shows it.
const MarkdownEditor = lazy(async () => {
  const { MarkdownEditor } = await import("./markdown-editor.tsx");
  return { default: MarkdownEditor };
});

export function LazyMarkdownEditor(props: ComponentProps<typeof MarkdownEditor>) {
  return (
    <Suspense fallback={<Skeleton className="h-72 w-full" />}>
      <MarkdownEditor {...props} />
    </Suspense>
  );
}
