import { Link } from "@tanstack/react-router";
import { useTranslations } from "use-intl";

import { Badge } from "@/components/shadcn/badge";
import { Rating } from "@/features/reviews/ui/rating.tsx";
import { useSettings } from "@/features/settings/use-settings.ts";
import { formatMoney } from "@/lib/money.ts";
import type { ProductSummary } from "@/lib/store-api.ts";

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
    <article className="group relative flex flex-col gap-3">
      <div className="relative overflow-hidden rounded-xl border bg-muted">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt=""
            loading="lazy"
            className="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="aspect-square" />
        )}
        <div className="absolute top-2 left-2 flex flex-wrap gap-1">
          {product.isOutOfStock ? <Badge variant="secondary">{t("outOfStock")}</Badge> : null}
          {product.tags.map((tag) => (
            // Tag colors are data, chosen in the admin.
            <Badge key={tag.name} style={{ backgroundColor: tag.color }} className="text-white">
              {tag.name}
            </Badge>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-xs text-muted-foreground">{product.vendorName}</p>
        <h3 className="leading-snug font-medium">
          {/* The link covers the whole card. */}
          <Link
            to="/products/$slug"
            params={{ slug: product.slug }}
            onClick={onNavigate}
            className="rounded-xl outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
          >
            {product.name}
          </Link>
        </h3>
        <div className="flex items-center justify-between gap-2">
          <p className="font-semibold tabular-nums">{formatMoney(product.priceCents, currency)}</p>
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
    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  );
}
