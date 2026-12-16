import type { InferClientResponse } from "@better-rest/core";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronDownIcon } from "lucide-react";
import { type ReactNode, useState } from "react";
import { useTranslations } from "use-intl";

import { CardCarousel } from "@/components/card-carousel.tsx";
import { Markdown } from "@/components/markdown.tsx";
import { Badge } from "@/components/shadcn/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/shadcn/breadcrumb";
import { Button } from "@/components/shadcn/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/shadcn/collapsible";
import { toast } from "@/components/shadcn/toast";
import { StoreSection } from "@/components/store-section.tsx";
import { useCartSheet } from "@/features/cart/cart-sheet.tsx";
import { getMaxQuantity } from "@/features/cart/cart.ts";
import { QuantityInput } from "@/features/cart/quantity-input.tsx";
import { addToCart } from "@/features/cart/use-cart.ts";
import { ProductReviews } from "@/features/reviews/ui/product-reviews.tsx";
import { Rating } from "@/features/reviews/ui/rating.tsx";
import { useSettings } from "@/features/settings/use-settings.ts";
import { formatMoney } from "@/lib/money.ts";
import {
  type ProductDetail,
  type ProductSummary,
  storeApi,
  type storeClient,
} from "@/lib/store-api.ts";

import { ProductCard } from "./product-card.tsx";
import { ProductImages } from "./product-images.tsx";

type Reviews = InferClientResponse<typeof storeClient.reviews.getByProduct>["body"];

/** Below this the remaining stock is worth telling. */
const LOW_STOCK = 5;

export function ProductPage({
  product,
  reviews,
  related,
}: {
  product: ProductDetail;
  reviews: Reviews;
  /** Others from the same category. */
  related: ProductSummary[];
}) {
  const t = useTranslations("product");
  const tProducts = useTranslations("products");
  const { currency, vatRate } = useSettings();

  return (
    <div className="flex flex-col gap-24">
      <div className="flex flex-col gap-6">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link to="/products" />}>{tProducts("title")}</BreadcrumbLink>
            </BreadcrumbItem>
            {product.category ? (
              <>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink
                    render={<Link to="/products" search={{ category: product.category.slug }} />}
                  >
                    {product.category.name}
                  </BreadcrumbLink>
                </BreadcrumbItem>
              </>
            ) : null}
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{product.name}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="grid gap-10 md:grid-cols-2 lg:gap-20">
          <ProductImages name={product.name} imageUrls={product.imageUrls} />

          <div className="flex flex-col gap-8 md:sticky md:top-24 md:self-start">
            <div className="flex flex-col gap-3">
              <Link
                to="/vendors/$slug"
                params={{ slug: product.vendorSlug }}
                className="w-fit text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                {t("soldBy", { vendor: product.vendorName })}
              </Link>
              <h1 className="text-4xl font-semibold tracking-tight text-balance lg:text-5xl">
                {product.name}
              </h1>
              <p className="text-lg text-pretty text-muted-foreground">{product.headline}</p>
              {product.reviewCount > 0 ? (
                <a href="#reviews" className="w-fit">
                  <Rating value={product.avgRating} count={product.reviewCount} />
                </a>
              ) : null}
            </div>

            <div>
              <p className="text-3xl font-semibold tabular-nums">
                {formatMoney(product.priceCents, currency)}
              </p>
              <p className="text-sm text-muted-foreground">{t("includesVat", { rate: vatRate })}</p>
            </div>

            <BuyBox key={product.id} product={product} />

            <div className="border-y">
              <Details title={t("description")} defaultOpen>
                <Markdown>{product.fullDescription}</Markdown>
              </Details>
              <Details title={t("delivery")}>
                <p className="leading-relaxed">
                  {t.rich("deliveryText", {
                    returns: (text) => (
                      <Link
                        to="/legal/$slug"
                        params={{ slug: "returns-and-cancellation" }}
                        className="underline underline-offset-4"
                      >
                        {text}
                      </Link>
                    ),
                  })}
                </p>
              </Details>
            </div>

            <PaymentMethods />
          </div>
        </div>
      </div>

      {related.length > 0 && product.category ? (
        <StoreSection title={t("related", { category: product.category.name })}>
          <CardCarousel
            label={t("related", { category: product.category.name })}
            items={related}
            renderItem={(item) => <ProductCard product={item} />}
          />
        </StoreSection>
      ) : null}

      <ProductReviews reviews={reviews} />
    </div>
  );
}

function Details({
  title,
  defaultOpen = false,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  return (
    <Collapsible defaultOpen={defaultOpen} className="border-b last:border-b-0">
      <CollapsibleTrigger className="group flex w-full items-center justify-between gap-4 rounded-md py-4 text-left font-heading font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        {title}
        <ChevronDownIcon
          className="size-5 transition-transform group-aria-expanded:rotate-180"
          aria-hidden
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="pb-6">{children}</CollapsibleContent>
    </Collapsible>
  );
}

/** Logos of the payment provider's methods. Read in the browser, as the page is fine without. */
function PaymentMethods() {
  const t = useTranslations("product");
  const { data: methods = [] } = useQuery(
    storeApi.checkout.getPaymentMethods.queryOptions({
      staleTime: Infinity,
      select: ({ body }) => body.paytrailMethods,
    }),
  );
  if (methods.length === 0) return null;

  return (
    <ul aria-label={t("paymentMethods")} className="flex flex-wrap gap-2">
      {methods.map(({ id, name, imageUrl }) => (
        <li key={id} className="rounded-md border bg-white px-2 py-1">
          <img src={imageUrl} alt={name} loading="lazy" className="h-6 w-10 object-contain" />
        </li>
      ))}
    </ul>
  );
}

function BuyBox({ product }: { product: ProductDetail }) {
  const t = useTranslations("product");
  const { openCart } = useCartSheet();
  const [quantity, setQuantity] = useState(1);
  const maxQuantity = getMaxQuantity(product);

  const buy = () => {
    if (addToCart(product, quantity).added === 0) {
      toast.add({ type: "warning", title: t("limitReached") });
    }
    openCart();
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <StockBadge availableStock={product.availableStock} />
        {product.purchaseLimitPerOrder > 0 ? (
          <Badge variant="outline">
            {t("purchaseLimit", { count: product.purchaseLimitPerOrder })}
          </Badge>
        ) : null}
      </div>
      {product.isOutOfStock ? null : (
        <div className="flex flex-wrap gap-3">
          <QuantityInput value={quantity} max={maxQuantity} onChange={setQuantity} />
          <Button className="h-12 flex-1 text-base shadow-soft" onClick={buy}>
            {t("addToCart")}
          </Button>
        </div>
      )}
    </div>
  );
}

function StockBadge({ availableStock }: { availableStock: number }) {
  const t = useTranslations("product");

  if (availableStock <= 0) return <Badge variant="secondary">{t("outOfStock")}</Badge>;
  if (availableStock <= LOW_STOCK) {
    return (
      <Badge variant="outline" className="text-warning">
        {t("lowStock", { count: availableStock })}
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="text-success">
      {t("inStock")}
    </Badge>
  );
}
