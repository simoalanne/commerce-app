import { Link } from "@tanstack/react-router";
import { SearchIcon, ShoppingBagIcon, StoreIcon } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { useTranslations } from "use-intl";

import { Badge } from "@/components/shadcn/badge";
import { Button } from "@/components/shadcn/button";
import { useHasHero } from "@/components/use-has-hero.ts";
import { useCartSheet } from "@/features/cart/cart-sheet.tsx";
import { countItems } from "@/features/cart/cart.ts";
import { cartButtonProps } from "@/features/cart/fly-to-cart.ts";
import { useCart } from "@/features/cart/use-cart.ts";
import { SearchDialog } from "@/features/catalog/ui/search-dialog.tsx";
import { useSettings } from "@/features/settings/use-settings.ts";
import { cn } from "@/lib/utils.ts";

const iconButton =
  "relative size-10 hover:bg-primary-foreground/15 hover:text-primary-foreground aria-expanded:bg-primary-foreground/15 aria-expanded:text-primary-foreground";

export function StoreHeader() {
  const t = useTranslations("header");
  const tDemo = useTranslations("demo");
  const settings = useSettings();
  const hasHero = useHasHero();
  const isScrolled = useIsScrolled();

  return (
    <>
      {settings.demoMode ? (
        <p className="bg-muted px-4 py-2 text-center text-xs text-muted-foreground">
          {tDemo("banner")}
        </p>
      ) : null}
      <header
        className={cn(
          "sticky top-0 z-40 text-primary-foreground transition-colors duration-300",
          hasHero && !isScrolled ? "bg-transparent" : "bg-primary",
        )}
      >
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-4 px-4 sm:gap-10 sm:px-6">
          <Link
            to="/"
            className="flex min-w-0 items-center gap-2 font-heading text-lg font-semibold tracking-tight"
          >
            <StoreIcon className="size-5 shrink-0" aria-hidden />
            <span className="truncate">{settings.storeName}</span>
          </Link>
          <nav aria-label={t("mainNavigation")} className="flex gap-4 text-sm font-medium sm:gap-8">
            <Link to="/products" className="group">
              <RollingLabel>{t("products")}</RollingLabel>
            </Link>
            <Link to="/vendors" className="group">
              <RollingLabel>{t("vendors")}</RollingLabel>
            </Link>
          </nav>
          <div className="ml-auto flex gap-1">
            <SearchButton />
            <CartButton />
          </div>
        </div>
      </header>
    </>
  );
}

/** Rolls up to an underlined copy of itself while its `group` link is hovered. */
function RollingLabel({ children }: { children: ReactNode }) {
  return (
    <span className="flex h-6 flex-col overflow-hidden leading-6">
      <span className="transition-transform duration-300 group-hover:-translate-y-full motion-reduce:transition-none">
        {children}
      </span>
      <span
        aria-hidden
        className="underline decoration-2 underline-offset-4 transition-transform duration-300 group-hover:-translate-y-full motion-reduce:transition-none"
      >
        {children}
      </span>
    </span>
  );
}

function SearchButton() {
  const t = useTranslations("header");
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className={iconButton}
        aria-label={t("searchLabel")}
        onClick={() => setIsOpen(true)}
      >
        <SearchIcon className="size-5" />
      </Button>
      <SearchDialog open={isOpen} onOpenChange={setIsOpen} />
    </>
  );
}

function CartButton() {
  const t = useTranslations("header");
  const count = countItems(useCart());
  const { openCart } = useCartSheet();

  return (
    <Button
      {...cartButtonProps}
      variant="ghost"
      size="icon"
      className={iconButton}
      aria-label={t("openCart", { count })}
      onClick={openCart}
    >
      <ShoppingBagIcon className="size-5" />
      {count > 0 ? (
        <Badge variant="secondary" className="absolute -top-0.5 -right-0.5 px-1.5 tabular-nums">
          {count}
        </Badge>
      ) : null}
    </Button>
  );
}

const useIsScrolled = () => {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const update = () => setIsScrolled(window.scrollY > 8);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return isScrolled;
};
