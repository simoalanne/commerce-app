import type { Key, ReactNode } from "react";
import { useTranslations } from "use-intl";

import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/shadcn/carousel";
import { cn } from "@/lib/utils.ts";

/** Cards in one row that can be swiped, or paged with the buttons below it. */
export function CardCarousel<T extends { id: Key }>({
  label,
  items,
  itemClassName = "basis-3/5 sm:basis-2/5 md:basis-1/3 lg:basis-1/4",
  renderItem,
}: {
  label: string;
  items: T[];
  itemClassName?: string;
  renderItem: (item: T) => ReactNode;
}) {
  const t = useTranslations("product");

  return (
    <Carousel aria-label={label} opts={{ align: "start", slidesToScroll: "auto" }}>
      {/* Room above for cards that rise when hovered. */}
      <CarouselContent className="pt-2 sm:-ml-6">
        {items.map((item) => (
          <CarouselItem key={item.id} className={cn("sm:pl-6", itemClassName)}>
            {renderItem(item)}
          </CarouselItem>
        ))}
      </CarouselContent>
      <div className="mt-6 flex justify-end gap-2 has-[:disabled+:disabled]:hidden">
        <CarouselPrevious size="icon-lg" className="static my-0" aria-label={t("previous")} />
        <CarouselNext size="icon-lg" className="static my-0" aria-label={t("next")} />
      </div>
    </Carousel>
  );
}
