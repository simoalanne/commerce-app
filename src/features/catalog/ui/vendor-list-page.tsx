import type { InferClientResponse } from "@better-rest/core";
import { Link } from "@tanstack/react-router";
import { useTranslations } from "use-intl";

import { Badge } from "@/components/shadcn/badge";
import { Rating } from "@/features/reviews/ui/rating.tsx";
import type { storeClient } from "@/lib/store-api.ts";

type Vendors = InferClientResponse<typeof storeClient.vendors.getAll>["body"];

export function VendorListPage({ vendors }: { vendors: Vendors }) {
  const t = useTranslations("vendors");

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-3">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{t("title")}</h1>
        <p className="text-lg text-muted-foreground">{t("description")}</p>
      </div>
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {vendors.map((vendor) => (
          <li key={vendor.id}>
            <VendorCard vendor={vendor} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function VendorCard({ vendor }: { vendor: Vendors[number] }) {
  return (
    <Link
      to="/vendors/$slug"
      params={{ slug: vendor.slug }}
      className="group flex h-full flex-col overflow-hidden rounded-3xl border bg-card transition duration-300 hover:-translate-y-1 hover:shadow-soft motion-reduce:transition-none"
    >
      <span className="aspect-4/3 overflow-hidden bg-muted">
        {vendor.imageUrl ? (
          <img
            src={vendor.imageUrl}
            alt=""
            className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : null}
      </span>
      <span className="flex flex-1 flex-col gap-3 p-6">
        <span className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-heading text-2xl font-semibold tracking-tight">{vendor.name}</span>
          {vendor.avgRating !== null ? (
            <Rating value={vendor.avgRating} count={vendor.totalRatings ?? undefined} />
          ) : null}
        </span>
        <span className="flex-1 text-muted-foreground">{vendor.slogan}</span>
        <span className="flex flex-wrap gap-2">
          {vendor.tags.map((tag) => (
            <Badge key={tag} variant="secondary">
              {tag}
            </Badge>
          ))}
        </span>
      </span>
    </Link>
  );
}
