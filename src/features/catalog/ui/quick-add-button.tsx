import { PlusIcon } from "lucide-react";
import { useTranslations } from "use-intl";

import { Button } from "@/components/shadcn/button";
import { toast } from "@/components/shadcn/toast";
import { flyToCart } from "@/features/cart/fly-to-cart.ts";
import { addToCart } from "@/features/cart/use-cart.ts";
import type { ProductSummary } from "@/lib/store-api.ts";

/** Puts one in the cart without leaving the list. */
export function QuickAddButton({ product }: { product: ProductSummary }) {
  const t = useTranslations("product");

  return (
    <Button
      size="icon"
      className="size-11 shadow-soft hover:-translate-y-0.5 hover:bg-primary"
      aria-label={t("quickAdd", { name: product.name })}
      onClick={(event) => {
        if (addToCart(product, 1).added === 0) {
          toast.add({ type: "warning", title: t("limitReached") });
          return;
        }
        flyToCart(event.currentTarget, product.imageUrl);
      }}
    >
      <PlusIcon className="size-5" />
    </Button>
  );
}
