import type { InferClientResponse } from "@better-rest/core";
import { useNavigate } from "@tanstack/react-router";
import { SearchXIcon } from "lucide-react";
import { useTranslations } from "use-intl";

import { ButtonLink } from "@/components/button-link.tsx";
import { Button } from "@/components/shadcn/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/shadcn/empty";
import { NativeSelect, NativeSelectOption } from "@/components/shadcn/native-select";
import { Pagination, PaginationContent, PaginationItem } from "@/components/shadcn/pagination";
import type { storeClient } from "@/lib/store-api.ts";

import { ProductGrid } from "./product-card.tsx";

type Sort = "newest" | "price-asc" | "price-desc";
type Search = { q?: string; category?: string; sort?: Sort; page: number };
type Products = InferClientResponse<typeof storeClient.products.list>["body"];
type Categories = InferClientResponse<typeof storeClient.categories.getAll>["body"];

export function ProductListPage({
  products,
  categories,
  category,
  search,
}: {
  products: Products;
  categories: Categories;
  category: Categories[number] | undefined;
  search: Search;
}) {
  const t = useTranslations("products");
  const navigate = useNavigate();
  // A filter changes what there is to page through, so it starts over.
  const filter = (change: Partial<Search>) =>
    void navigate({ to: "/products", search: { ...search, ...change, page: 1 } });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight">
          {search.q ? t("searchResults", { query: search.q }) : (category?.name ?? t("title"))}
        </h1>
        <p className="text-sm text-muted-foreground" role="status">
          {t("resultsCount", { count: products.total })}
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <NativeSelect
          aria-label={t("category")}
          value={category?.slug ?? ""}
          onChange={(event) => filter({ category: event.target.value || undefined })}
        >
          <NativeSelectOption value="">{t("allCategories")}</NativeSelectOption>
          {categories.map(({ id, slug, name }) => (
            <NativeSelectOption key={id} value={slug}>
              {name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label={t("sort")}
          value={search.sort ?? ""}
          onChange={(event) => filter({ sort: toSort(event.target.value) })}
        >
          <NativeSelectOption value="">
            {search.q ? t("sortBestMatch") : t("sortDefault")}
          </NativeSelectOption>
          {search.q ? (
            <NativeSelectOption value="newest">{t("sortNewest")}</NativeSelectOption>
          ) : null}
          <NativeSelectOption value="price-asc">{t("sortPriceAsc")}</NativeSelectOption>
          <NativeSelectOption value="price-desc">{t("sortPriceDesc")}</NativeSelectOption>
        </NativeSelect>
      </div>

      {products.items.length > 0 ? (
        <ProductGrid products={products.items} />
      ) : (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchXIcon />
            </EmptyMedia>
            <EmptyTitle>{t("emptyTitle")}</EmptyTitle>
            <EmptyDescription>{t("emptyDescription")}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <ButtonLink variant="outline" to="/products">
              {t("clearFilters")}
            </ButtonLink>
          </EmptyContent>
        </Empty>
      )}

      {products.pageCount > 1 ? (
        <Pagination aria-label={t("pages")}>
          <PaginationContent>
            <PageLink search={search} page={search.page - 1} pageCount={products.pageCount}>
              {t("previousPage")}
            </PageLink>
            {Array.from({ length: products.pageCount }, (_, index) => index + 1).map((page) => (
              <PageLink
                key={page}
                search={search}
                page={page}
                pageCount={products.pageCount}
                label={t("page", { page })}
              >
                {page}
              </PageLink>
            ))}
            <PageLink search={search} page={search.page + 1} pageCount={products.pageCount}>
              {t("nextPage")}
            </PageLink>
          </PaginationContent>
        </Pagination>
      ) : null}
    </div>
  );
}

const toSort = (value: string): Sort | undefined =>
  value === "newest" || value === "price-asc" || value === "price-desc" ? value : undefined;

function PageLink({
  search,
  page,
  pageCount,
  label,
  children,
}: {
  search: Search;
  page: number;
  pageCount: number;
  label?: string;
  children: string | number;
}) {
  const isCurrent = page === search.page;
  const exists = page >= 1 && page <= pageCount;

  return (
    <PaginationItem>
      {exists ? (
        <ButtonLink
          variant={isCurrent ? "outline" : "ghost"}
          aria-label={label}
          aria-current={isCurrent ? "page" : undefined}
          to="/products"
          search={{ ...search, page }}
        >
          {children}
        </ButtonLink>
      ) : (
        <Button variant="ghost" disabled>
          {children}
        </Button>
      )}
    </PaginationItem>
  );
}
