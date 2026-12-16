import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { SearchIcon, ShoppingBagIcon, StoreIcon } from "lucide-react";
import { useTranslations } from "use-intl";

import { ButtonLink } from "@/components/button-link.tsx";
import { Badge } from "@/components/shadcn/badge";
import { Button } from "@/components/shadcn/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/shadcn/input-group";
import { useCartSheet } from "@/features/cart/cart-sheet.tsx";
import { countItems } from "@/features/cart/cart.ts";
import { useCart } from "@/features/cart/use-cart.ts";
import { useSettings } from "@/features/settings/use-settings.ts";

export function StoreHeader() {
  const t = useTranslations("header");
  const tDemo = useTranslations("demo");
  const settings = useSettings();

  return (
    <>
      {settings.demoMode ? (
        <p className="bg-muted px-4 py-2 text-center text-xs text-muted-foreground">
          {tDemo("banner")}
        </p>
      ) : null}
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:flex-nowrap sm:px-6">
          <Link to="/" className="flex items-center gap-2 text-lg font-semibold">
            <StoreIcon className="size-5" aria-hidden />
            {settings.storeName}
          </Link>
          <nav aria-label={t("mainNavigation")}>
            <ButtonLink variant="ghost" to="/products" activeProps={{ "data-active": true }}>
              {t("products")}
            </ButtonLink>
          </nav>
          <ProductSearch />
          <CartButton />
        </div>
      </header>
    </>
  );
}

function ProductSearch() {
  const t = useTranslations("header");
  const navigate = useNavigate();
  const { q = "" } = useSearch({ strict: false });

  return (
    <form
      role="search"
      className="order-last w-full sm:order-none sm:ml-auto sm:max-w-xs"
      onSubmit={(event) => {
        event.preventDefault();
        const query = new FormData(event.currentTarget).get("q");
        const text = typeof query === "string" ? query.trim() : "";
        void navigate({ to: "/products", search: { q: text || undefined } });
      }}
    >
      <InputGroup>
        <InputGroupAddon>
          <SearchIcon />
        </InputGroupAddon>
        <InputGroupInput
          // Starts over when the search in the URL changes, such as with the back button.
          key={q}
          type="search"
          name="q"
          defaultValue={q}
          aria-label={t("searchLabel")}
          placeholder={t("searchPlaceholder")}
        />
      </InputGroup>
    </form>
  );
}

function CartButton() {
  const t = useTranslations("header");
  const count = countItems(useCart());
  const { openCart } = useCartSheet();

  return (
    <Button
      variant="outline"
      size="icon"
      className="relative ml-auto sm:ml-0"
      aria-label={t("openCart", { count })}
      onClick={openCart}
    >
      <ShoppingBagIcon />
      {count > 0 ? (
        <Badge className="absolute -top-2 -right-2 px-1.5 tabular-nums">{count}</Badge>
      ) : null}
    </Button>
  );
}
