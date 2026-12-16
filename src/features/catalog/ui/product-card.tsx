import { Link } from "@tanstack/react-router";
import { useTranslations } from "use-intl";

import { Badge } from "@/components/shadcn/badge";
import { Rating } from "@/features/reviews/ui/rating.tsx";
import { useSettings } from "@/features/settings/use-settings.ts";
import { formatMoney } from "@/lib/money.ts";
import type { ProductSummary } from "@/lib/store-api.ts";
import { cn } from "@/lib/utils.ts";

import { QuickAddButton } from "./quick-add-button.tsx";

/** One product in a list. Used by the store's pages and the assistant. */
export function ProductCard({
  product,
  onNavigate,
}: {
  product: ProductSummary;
  onNavigate?: () => void;
}) {
  const t = useTranslations("product");
  const { currency } = useSettings();

  return (
    <article className="group relative flex flex-col gap-3 transition-transform duration-300 focus-within:-translate-y-1 hover:-translate-y-1 motion-reduce:transition-none">
      <div className="relative">
        <div className="aspect-4/5 overflow-hidden rounded-2xl bg-muted">
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt=""
              loading="lazy"
              className={cn(
                "size-full object-cover transition-transform duration-500 group-hover:scale-105",
                product.isOutOfStock && "opacity-50 grayscale",
              )}
            />
          ) : null}
        </div>
        <div className="absolute top-3 left-3 flex flex-wrap gap-1">
          {product.isOutOfStock ? <Badge variant="secondary">{t("outOfStock")}</Badge> : null}
          {product.tags.map((tag) => (
            // Tag colors are data, chosen in the admin.
            <Badge key={tag.name} style={{ backgroundColor: tag.color }} className="text-white">
              {tag.name}
            </Badge>
          ))}
        </div>
        {product.isOutOfStock ? null : (
          // Above the link, which covers the whole card.
          <div className="absolute right-3 bottom-3 z-10">
            <QuickAddButton product={product} />
          </div>
        )}
      </div>
      <div className="flex flex-col gap-1">
        <h3 className="text-lg leading-snug font-semibold">
          <Link
            to="/products/$slug"
            params={{ slug: product.slug }}
            onClick={onNavigate}
            className="outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
          >
            {product.name}
          </Link>
        </h3>
        <p className="text-sm text-muted-foreground">{product.vendorName}</p>
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <p className="text-lg font-semibold tabular-nums">
            {formatMoney(product.priceCents, currency)}
          </p>
          {product.reviewCount > 0 ? (
            <Rating value={product.avgRating} count={product.reviewCount} />
          ) : null}
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ products }: { products: ProductSummary[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3">
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  );
}
