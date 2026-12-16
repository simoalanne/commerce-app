import { ArrowRightIcon } from "lucide-react";
import { useTranslations } from "use-intl";

import { ButtonLink } from "@/components/button-link.tsx";
import { useSettings } from "@/features/settings/use-settings.ts";
import type { ProductSummary } from "@/lib/store-api.ts";
import { cn } from "@/lib/utils.ts";

// Columns of different heights, cut off by the edges of the hero.
const columns = ["lg:-translate-y-12", "translate-y-10"];

/** Fills the first screen, with the featured products' pictures beside the tagline. */
export function HomeHero({ products }: { products: ProductSummary[] }) {
  const t = useTranslations("home");
  const { tagline } = useSettings();
  const pictures = products.filter((product) => product.imageUrl).slice(0, 6);

  return (
    <section className="overflow-hidden bg-hero text-primary-foreground">
      <div className="mx-auto grid min-h-svh w-full max-w-7xl gap-10 px-4 pt-28 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:pt-0">
        <div className="flex flex-col items-start justify-end gap-6 lg:justify-center">
          <h1 className="text-5xl leading-none font-medium tracking-tight text-balance sm:text-6xl xl:text-7xl">
            {tagline}
          </h1>
          <p className="max-w-md text-lg text-pretty text-primary-foreground/75">
            {t("heroDescription")}
          </p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink variant="secondary" className="h-12 px-6 text-base" to="/products">
              {t("startShopping")}
              <ArrowRightIcon data-icon="inline-end" />
            </ButtonLink>
            <ButtonLink
              variant="ghost"
              className="h-12 border-primary-foreground/25 bg-primary-foreground/10 px-6 text-base hover:bg-primary-foreground/20 hover:text-primary-foreground"
              to="/vendors"
            >
              {t("meetVendors")}
            </ButtonLink>
          </div>
        </div>

        {/* Decoration: the same products are in the list right below. */}
        <div aria-hidden className="relative min-h-72">
          <div className="absolute inset-0 grid grid-cols-2 items-start gap-4 sm:gap-6 lg:items-center">
            {columns.map((offset, column) => (
              <div key={offset} className={cn("flex flex-col gap-4 sm:gap-6", offset)}>
                {pictures
                  .filter((_, index) => index % columns.length === column)
                  .map((product) => (
                    <img
                      key={product.id}
                      src={product.imageUrl ?? undefined}
                      alt=""
                      className="aspect-4/5 w-full rounded-3xl object-cover"
                    />
                  ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
