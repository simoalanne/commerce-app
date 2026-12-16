import { createFileRoute, Outlet } from "@tanstack/react-router";
import { IntlProvider } from "use-intl";

import { StoreFooter } from "@/components/store-footer.tsx";
import { StoreHeader } from "@/components/store-header.tsx";
import { useHasHero } from "@/components/use-has-hero.ts";
import { AssistantButton } from "@/features/assistant/ui/assistant-button.tsx";
import { CartSheetProvider } from "@/features/cart/cart-sheet.tsx";
import { locale, messages } from "@/lib/i18n.ts";
import { cn } from "@/lib/utils.ts";

export const Route = createFileRoute("/_store")({ component: StoreLayout });

function StoreLayout() {
  const hasHero = useHasHero();

  return (
    <IntlProvider locale={locale} messages={messages} timeZone="UTC">
      <CartSheetProvider>
        <div className="flex min-h-svh flex-col">
          <StoreHeader />
          <main
            className={cn(
              "flex-1",
              hasHero ? "-mt-16" : "mx-auto w-full max-w-7xl px-4 pt-10 pb-20 sm:px-6",
            )}
          >
            <Outlet />
          </main>
          <StoreFooter />
        </div>
        <AssistantButton />
      </CartSheetProvider>
    </IntlProvider>
  );
}
