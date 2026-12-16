import type { InferClientResponse } from "@better-rest/core";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslations } from "use-intl";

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
import { toast } from "@/components/shadcn/toast";
import { useCartSheet } from "@/features/cart/cart-sheet.tsx";
import { getMaxQuantity } from "@/features/cart/cart.ts";
import { QuantityInput } from "@/features/cart/quantity-input.tsx";
import { addToCart } from "@/features/cart/use-cart.ts";
import { ProductReviews } from "@/features/reviews/ui/product-reviews.tsx";
import { Rating } from "@/features/reviews/ui/rating.tsx";
import { useSettings } from "@/features/settings/use-settings.ts";
import { formatMoney } from "@/lib/money.ts";
import type { ProductDetail, storeClient } from "@/lib/store-api.ts";

import { ProductImages } from "./product-images.tsx";

type Reviews = InferClientResponse<typeof storeClient.reviews.getByProduct>["body"];

/** Below this the remaining stock is worth telling. */
const LOW_STOCK = 5;

export function ProductPage({ product, reviews }: { product: ProductDetail; reviews: Reviews }) {
  const t = useTranslations("product");
  const tProducts = useTranslations("products");
  const { currency, vatRate } = useSettings();

  return (
    <div className="flex flex-col gap-12">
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

        <div className="grid gap-8 md:grid-cols-2 lg:gap-12">
          <ProductImages name={product.name} imageUrls={product.imageUrls} />

          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <p className="text-sm text-muted-foreground">
                {t("soldBy", { vendor: product.vendorName })}
              </p>
              <h1 className="text-3xl font-semibold tracking-tight text-balance">{product.name}</h1>
              <p className="text-lg text-muted-foreground">{product.headline}</p>
              {product.reviewCount > 0 ? (
                <a href="#reviews" className="w-fit">
                  <Rating value={product.avgRating} count={product.reviewCount} />
                </a>
              ) : null}
            </div>

            <div>
              <p className="text-2xl font-semibold tabular-nums">
                {formatMoney(product.priceCents, currency)}
              </p>
              <p className="text-sm text-muted-foreground">{t("includesVat", { rate: vatRate })}</p>
            </div>

            <BuyBox key={product.id} product={product} />

            <section className="flex flex-col gap-2 border-t pt-6">
              <h2 className="font-semibold">{t("description")}</h2>
              <Markdown>{product.fullDescription}</Markdown>
            </section>
          </div>
        </div>
      </div>

      <ProductReviews reviews={reviews} />
    </div>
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
          <Button className="flex-1 sm:max-w-64" onClick={buy}>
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
