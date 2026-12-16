import type { InferClientResponse } from "@better-rest/core";
import { Link } from "@tanstack/react-router";
import { ArrowRightIcon } from "lucide-react";
import { useTranslations } from "use-intl";

import { Markdown } from "@/components/markdown.tsx";
import { Badge } from "@/components/shadcn/badge";
import { StoreSection } from "@/components/store-section.tsx";
import { ReviewCard } from "@/features/reviews/ui/review-card.tsx";
import type { storeClient } from "@/lib/store-api.ts";

import { ProductGrid } from "./product-card.tsx";

type Vendor = InferClientResponse<typeof storeClient.vendors.getBySlug>["body"];
type Products = InferClientResponse<typeof storeClient.products.list>["body"];
type Reviews = InferClientResponse<typeof storeClient.vendors.getReviews>["body"];

export function VendorPage({
  vendor,
  products,
  reviews,
}: {
  vendor: Vendor;
  /** The first page of them. */
  products: Products;
  reviews: Reviews;
}) {
  const t = useTranslations("vendors");

  return (
    <>
      <section className="relative flex min-h-96 items-end overflow-hidden bg-hero text-white sm:h-svh sm:max-h-160">
        {vendor.imageUrl ? (
          <>
            <img src={vendor.imageUrl} alt="" className="absolute inset-0 size-full object-cover" />
            {/* Keeps the header and the text readable on any picture. */}
            <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/30 to-black/60" />
          </>
        ) : null}
        <div className="relative mx-auto flex w-full max-w-7xl flex-col items-start gap-4 px-4 pt-28 pb-12 sm:px-6">
          <div className="flex flex-wrap gap-2">
            {vendor.tags.map((tag) => (
              <Badge key={tag} variant="secondary">
                {tag}
              </Badge>
            ))}
          </div>
          <h1 className="text-5xl font-medium tracking-tight text-balance sm:text-7xl">
            {vendor.name}
          </h1>
          <p className="max-w-2xl text-lg text-pretty sm:text-2xl">{vendor.slogan}</p>
        </div>
      </section>

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-24 px-4 py-20 sm:px-6">
        <section className="grid gap-6 md:grid-cols-3">
          <h2 className="text-3xl font-semibold tracking-tight">{t("story")}</h2>
          <div className="text-lg md:col-span-2">
            <Markdown>{vendor.story}</Markdown>
          </div>
        </section>

        <StoreSection
          title={t("products", { name: vendor.name })}
          action={
            products.pageCount > 1 ? (
              <Link
                to="/products"
                search={{ vendor: vendor.slug }}
                className="inline-flex items-center gap-2 font-semibold underline-offset-4 hover:underline"
              >
                {t("seeAll")}
                <ArrowRightIcon className="size-5" aria-hidden />
              </Link>
            ) : null
          }
        >
          {products.items.length > 0 ? (
            <ProductGrid products={products.items} />
          ) : (
            <p className="text-muted-foreground">{t("noProducts")}</p>
          )}
        </StoreSection>

        {reviews.length > 0 ? (
          <StoreSection title={t("reviews", { name: vendor.name })}>
            <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {reviews.map((review) => (
                <li key={review.id}>
                  <ReviewCard {...review} reviewer={review.reviewer.displayName} />
                </li>
              ))}
            </ul>
          </StoreSection>
        ) : null}
      </div>
    </>
  );
}
