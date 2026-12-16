import type { ProductDetail, StoreSettings } from "@/lib/store-api.ts";

/** The product for search engines, as schema.org JSON-LD. */
export const productStructuredData = (
  product: ProductDetail,
  settings: Pick<StoreSettings, "publicUrl" | "currency">,
) =>
  JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.headline,
    sku: product.sku,
    image: product.imageUrls,
    brand: { "@type": "Brand", name: product.vendorName },
    offers: {
      "@type": "Offer",
      url: new URL(`/products/${product.slug}`, settings.publicUrl).toString(),
      price: (product.priceCents / 100).toFixed(2),
      priceCurrency: settings.currency,
      availability: `https://schema.org/${product.isOutOfStock ? "OutOfStock" : "InStock"}`,
    },
    ...(product.reviewCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.avgRating,
            reviewCount: product.reviewCount,
          },
        }
      : {}),
    // Text from the admin must not be able to end the script element.
  }).replaceAll("<", String.raw`<`);
