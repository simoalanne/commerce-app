import type { InferClientResponse } from "@better-rest/core";
import { useNavigate } from "@tanstack/react-router";
import { ListFilterIcon, SearchXIcon } from "lucide-react";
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
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/shadcn/sheet";
import type { storeClient } from "@/lib/store-api.ts";

import { ProductGrid } from "./product-card.tsx";
import { ProductFilters, type ProductFiltersProps } from "./product-filters.tsx";
import { countFilters, ProductListUrl } from "./product-list-url.ts";

type Products = InferClientResponse<typeof storeClient.products.list>["body"];
type Categories = InferClientResponse<typeof storeClient.categories.getAll>["body"];
type Vendors = InferClientResponse<typeof storeClient.vendors.getAll>["body"];

export function ProductListPage({
  products,
  categories,
  vendors,
  title,
  url,
}: {
  products: Products;
  categories: Categories;
  vendors: Vendors;
  title: string;
  url: ProductListUrl;
}) {
  const t = useTranslations("products");
  const navigate = useNavigate();
  // What there is to page through changes, so paging starts over.
  const change = (changes: Partial<ProductListUrl>) =>
    void navigate({
      to: "/products",
      search: { ...url, ...changes, page: 1 },
      resetScroll: false,
    });
  const filters = { url, categories, vendors, onChange: change };

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          {url.q ? t("searchResults", { query: url.q }) : title}
        </h1>
        <p className="text-muted-foreground" role="status">
          {t("resultsCount", { count: products.total })}
        </p>
      </div>

      <div className="grid gap-x-12 gap-y-6 lg:grid-cols-4">
        <aside aria-label={t("filters")} className="hidden lg:block">
          <ProductFilters {...filters} />
        </aside>

        <div className="flex flex-col gap-6 lg:col-span-3">
          <div className="flex items-center justify-between gap-3 lg:justify-end">
            <FiltersSheet {...filters} total={products.total} />
            <NativeSelect
              aria-label={t("sort")}
              value={url.sort ?? ""}
              onChange={(event) =>
                change({ sort: ProductListUrl.shape.sort.parse(event.target.value) })
              }
            >
              <NativeSelectOption value="">
                {url.q ? t("sortBestMatch") : t("sortDefault")}
              </NativeSelectOption>
              {url.q ? (
                <NativeSelectOption value="newest">{t("sortNewest")}</NativeSelectOption>
              ) : null}
              <NativeSelectOption value="rating">{t("sortRating")}</NativeSelectOption>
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
                <PageLink url={url} page={url.page - 1} pageCount={products.pageCount}>
                  {t("previousPage")}
                </PageLink>
                {Array.from({ length: products.pageCount }, (_, index) => index + 1).map((page) => (
                  <PageLink
                    key={page}
                    url={url}
                    page={page}
                    pageCount={products.pageCount}
                    label={t("page", { page })}
                  >
                    {page}
                  </PageLink>
                ))}
                <PageLink url={url} page={url.page + 1} pageCount={products.pageCount}>
                  {t("nextPage")}
                </PageLink>
              </PaginationContent>
            </Pagination>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function FiltersSheet({ total, ...filters }: ProductFiltersProps & { total: number }) {
  const t = useTranslations("products");
  const count = countFilters(filters.url);

  return (
    <Sheet>
      <SheetTrigger render={<Button variant="outline" size="lg" className="lg:hidden" />}>
        <ListFilterIcon data-icon="inline-start" />
        {count > 0 ? t("filtersCount", { count }) : t("filters")}
      </SheetTrigger>
      <SheetContent side="left" className="w-full">
        <SheetHeader>
          <SheetTitle>{t("filters")}</SheetTitle>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-4">
          <ProductFilters {...filters} />
        </div>
        <SheetFooter className="border-t">
          <SheetClose render={<Button size="lg" />}>
            {t("showResults", { count: total })}
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

function PageLink({
  url,
  page,
  pageCount,
  label,
  children,
}: {
  url: ProductListUrl;
  page: number;
  pageCount: number;
  label?: string;
  children: string | number;
}) {
  const isCurrent = page === url.page;
  const exists = page >= 1 && page <= pageCount;

  return (
    <PaginationItem>
      {exists ? (
        <ButtonLink
          variant={isCurrent ? "outline" : "ghost"}
          aria-label={label}
          aria-current={isCurrent ? "page" : undefined}
          to="/products"
          search={{ ...url, page }}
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
