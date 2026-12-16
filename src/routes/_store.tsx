import { createFileRoute, Outlet } from "@tanstack/react-router";
import { IntlProvider } from "use-intl";

import { StoreFooter } from "@/components/store-footer.tsx";
import { StoreHeader } from "@/components/store-header.tsx";
import { AssistantButton } from "@/features/assistant/ui/assistant-button.tsx";
import { CartSheetProvider } from "@/features/cart/cart-sheet.tsx";
import { locale, messages } from "@/lib/i18n.ts";

export const Route = createFileRoute("/_store")({ component: StoreLayout });

function StoreLayout() {
  return (
    <IntlProvider locale={locale} messages={messages} timeZone="UTC">
      <CartSheetProvider>
        <div className="flex min-h-svh flex-col">
          <StoreHeader />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
            <Outlet />
          </main>
          <StoreFooter />
        </div>
        <AssistantButton />
      </CartSheetProvider>
    </IntlProvider>
  );
}
