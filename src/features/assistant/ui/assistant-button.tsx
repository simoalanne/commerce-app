import { useRouterState } from "@tanstack/react-router";
import { SparklesIcon } from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { useTranslations } from "use-intl";

import { Button } from "@/components/shadcn/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/shadcn/sheet";
import { Skeleton } from "@/components/shadcn/skeleton";
import { useSettings } from "@/features/settings/use-settings.ts";

// The chat and its markdown renderer are big, so they load when first opened.
const AssistantChat = lazy(async () => {
  const { AssistantChat } = await import("./assistant-chat.tsx");
  return { default: AssistantChat };
});

/** Opens the shopping assistant. Not shown at checkout, or without a model. */
export function AssistantButton() {
  const t = useTranslations("assistant");
  const { assistantEnabled } = useSettings();
  const isCheckout = useRouterState({
    select: ({ location }) => location.pathname === "/checkout",
  });
  const [isOpen, setIsOpen] = useState(false);

  if (!assistantEnabled || isCheckout) return null;

  return (
    <>
      <Button
        size="lg"
        className="fixed right-4 bottom-4 z-30 rounded-full shadow-lg sm:right-6 sm:bottom-6"
        onClick={() => setIsOpen(true)}
      >
        <SparklesIcon data-icon="inline-start" />
        {t("open")}
      </Button>
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetContent className="w-full gap-0 sm:max-w-md">
          <SheetHeader className="border-b">
            <SheetTitle>{t("title")}</SheetTitle>
            <SheetDescription>{t("description")}</SheetDescription>
          </SheetHeader>
          <Suspense fallback={<Skeleton className="m-4 flex-1" />}>
            <AssistantChat onNavigate={() => setIsOpen(false)} />
          </Suspense>
        </SheetContent>
      </Sheet>
    </>
  );
}
