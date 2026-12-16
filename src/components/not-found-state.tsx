import { SearchXIcon } from "lucide-react";

import { ButtonLink } from "@/components/button-link.tsx";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/shadcn/empty";

export function NotFoundState() {
  return (
    <Empty className="min-h-96">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <SearchXIcon />
        </EmptyMedia>
        <EmptyTitle>Page not found</EmptyTitle>
        <EmptyDescription>The address may be wrong, or the page is gone.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <ButtonLink variant="outline" to="/">
          Go to the front page
        </ButtonLink>
      </EmptyContent>
    </Empty>
  );
}
