import type { InferClientResponse } from "@better-rest/core";
import { Link } from "@tanstack/react-router";
import { ArrowRightIcon } from "lucide-react";
import { useTranslations } from "use-intl";

import { ButtonLink } from "@/components/button-link.tsx";
import { CardCarousel } from "@/components/card-carousel.tsx";
import { StoreSection } from "@/components/store-section.tsx";
import { ReviewCard } from "@/features/reviews/ui/review-card.tsx";
import type { ProductSummary, storeClient } from "@/lib/store-api.ts";

import { HomeHero } from "./home-hero.tsx";
import { ProductCard } from "./product-card.tsx";

type Categories = InferClientResponse<typeof storeClient.categories.getAll>["body"];
type Reviews = InferClientResponse<typeof storeClient.reviews.list>["body"];
type Vendor = InferClientResponse<typeof storeClient.vendors.getBySlug>["body"];

export function HomePage({
  featured,
  categories,
  vendor,
  reviews,
}: {
  featured: ProductSummary[];
  categories: Categories;
  /** The one whose story is told. */
  vendor: Vendor | undefined;
  reviews: Reviews;
}) {
  const t = useTranslations("home");

  return (
    <>
      <HomeHero products={featured} />

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-24 px-4 py-20 sm:gap-32 sm:px-6 sm:py-28">
        {featured.length > 0 ? (
          <StoreSection title={t("featured")} action={<SeeAllLink />}>
            <CardCarousel
              label={t("featured")}
              items={featured}
              renderItem={(product) => <ProductCard product={product} />}
            />
          </StoreSection>
        ) : null}

        <StoreSection title={t("categories")}>
          <ul className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {categories.map((category) => (
              <li key={category.id}>
                <CategoryTile category={category} />
              </li>
            ))}
          </ul>
        </StoreSection>

        {vendor ? <VendorStory vendor={vendor} /> : null}

        {reviews.reviews.length > 0 ? <HomeReviews reviews={reviews} /> : null}
      </div>

      <section className="bg-hero text-primary-foreground">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-8 px-4 py-24 text-center sm:py-32">
          <h2 className="text-4xl font-medium tracking-tight text-balance sm:text-5xl">
            {t("closingTitle")}
          </h2>
          <ButtonLink variant="secondary" className="h-12 px-6 text-base" to="/products">
            {t("closingLink")}
            <ArrowRightIcon data-icon="inline-end" />
          </ButtonLink>
        </div>
      </section>
    </>
  );
}

function SeeAllLink() {
  const t = useTranslations("home");

  return (
    <Link
      to="/products"
      className="inline-flex items-center gap-2 font-semibold underline-offset-4 hover:underline"
    >
      {t("seeAll")}
      <ArrowRightIcon className="size-5" aria-hidden />
    </Link>
  );
}

function CategoryTile({ category }: { category: Categories[number] }) {
  const t = useTranslations("home");

  return (
    <Link
      to="/products"
      search={{ category: category.slug }}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border bg-card transition duration-300 hover:-translate-y-1 hover:shadow-soft motion-reduce:transition-none"
    >
      <span className="aspect-4/3 overflow-hidden">
        <img
          src={category.imageUrl}
          alt=""
          loading="lazy"
          className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </span>
      <span className="flex items-center justify-between gap-2 p-4 sm:p-5">
        <span className="flex flex-col">
          <span className="font-heading text-lg font-semibold">{category.name}</span>
          <span className="text-sm text-muted-foreground">
            {t("productCount", { count: category.productCount })}
          </span>
        </span>
        <ArrowRightIcon
          className="size-5 shrink-0 transition-transform group-hover:translate-x-1"
          aria-hidden
        />
      </span>
    </Link>
  );
}

function VendorStory({ vendor }: { vendor: Vendor }) {
  const t = useTranslations("home");

  return (
    <section className="grid items-center gap-8 md:grid-cols-2 lg:gap-20">
      {vendor.imageUrl ? (
        <img
          src={vendor.imageUrl}
          alt=""
          loading="lazy"
          className="aspect-4/3 w-full rounded-3xl object-cover md:aspect-square"
        />
      ) : null}
      <div className="flex flex-col items-start gap-5">
        <p className="text-sm font-medium text-muted-foreground">{t("vendorEyebrow")}</p>
        <h2 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          {vendor.name}
        </h2>
        <p className="text-lg leading-relaxed text-pretty text-muted-foreground">{vendor.story}</p>
        <ButtonLink
          className="h-12 px-6 text-base"
          to="/vendors/$slug"
          params={{ slug: vendor.slug }}
        >
          {t("vendorLink")}
          <ArrowRightIcon data-icon="inline-end" />
        </ButtonLink>
      </div>
    </section>
  );
}

function HomeReviews({ reviews: { summary, reviews } }: { reviews: Reviews }) {
  const t = useTranslations("home");
  const tReviews = useTranslations("reviews");

  return (
    <StoreSection
      title={t("reviews")}
      action={
        <p className="text-muted-foreground">
          {t("reviewsSummary", { rating: summary.avgRating, count: summary.reviewCount })}
        </p>
      }
    >
      <CardCarousel
        label={t("reviews")}
        items={reviews}
        itemClassName="basis-5/6 sm:basis-1/2 lg:basis-1/3"
        renderItem={(review) => (
          <ReviewCard {...review} reviewer={review.customerName ?? tReviews("anonymous")}>
            {review.isProductActive ? (
              <Link
                to="/products/$slug"
                params={{ slug: review.productSlug }}
                className="flex items-center gap-3 border-t pt-4 text-sm font-medium hover:underline"
              >
                {review.productImageUrl ? (
                  <img
                    src={review.productImageUrl}
                    alt=""
                    loading="lazy"
                    className="size-10 rounded-md object-cover"
                  />
                ) : null}
                {review.productName}
              </Link>
            ) : null}
          </ReviewCard>
        )}
      />
    </StoreSection>
  );
}
