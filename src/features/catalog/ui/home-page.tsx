import type { InferClientResponse } from "@better-rest/core";
import { Link } from "@tanstack/react-router";
import { ArrowRightIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslations } from "use-intl";

import { ButtonLink } from "@/components/button-link.tsx";
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/shadcn/item";
import { useSettings } from "@/features/settings/use-settings.ts";
import type { ProductSummary, storeClient } from "@/lib/store-api.ts";

import { ProductGrid } from "./product-card.tsx";

type Categories = InferClientResponse<typeof storeClient.categories.getAll>["body"];

export function HomePage({
  featured,
  categories,
}: {
  featured: ProductSummary[];
  categories: Categories;
}) {
  const t = useTranslations("home");
  const settings = useSettings();

  return (
    <div className="flex flex-col gap-14">
      <section className="flex flex-col items-start gap-5 rounded-2xl bg-muted px-6 py-14 sm:px-12 sm:py-20">
        <h1 className="max-w-2xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          {settings.tagline}
        </h1>
        <ButtonLink size="lg" to="/products">
          {t("startShopping")}
          <ArrowRightIcon data-icon="inline-end" />
        </ButtonLink>
      </section>

      <HomeSection title={t("categories")}>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((category) => (
            <li key={category.id}>
              <Item
                variant="outline"
                render={<Link to="/products" search={{ category: category.slug }} />}
              >
                <ItemMedia variant="image" className="size-14">
                  <img src={category.imageUrl} alt="" />
                </ItemMedia>
                <ItemContent>
                  <ItemTitle>{category.name}</ItemTitle>
                  <ItemDescription>
                    {t("productCount", { count: category.productCount })}
                  </ItemDescription>
                </ItemContent>
              </Item>
            </li>
          ))}
        </ul>
      </HomeSection>

      {featured.length > 0 ? (
        <HomeSection
          title={t("featured")}
          action={
            <ButtonLink variant="ghost" to="/products">
              {t("seeAll")}
              <ArrowRightIcon data-icon="inline-end" />
            </ButtonLink>
          }
        >
          <ProductGrid products={featured} />
        </HomeSection>
      ) : null}
    </div>
  );
}

function HomeSection({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
