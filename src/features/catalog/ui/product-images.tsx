import { useTranslations } from "use-intl";

import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/shadcn/carousel";

const imageClassName = "aspect-square w-full rounded-2xl border bg-muted object-cover";

export function ProductImages({ name, imageUrls }: { name: string; imageUrls: string[] }) {
  const t = useTranslations("product");
  const [onlyImage] = imageUrls;

  if (imageUrls.length <= 1) {
    return onlyImage ? (
      <img src={onlyImage} alt={name} className={imageClassName} />
    ) : (
      <div className={imageClassName} />
    );
  }

  return (
    <Carousel aria-label={name}>
      <CarouselContent>
        {imageUrls.map((url, index) => (
          <CarouselItem key={url}>
            <img
              src={url}
              alt={t("imageOf", { name, index: index + 1 })}
              loading={index === 0 ? "eager" : "lazy"}
              className={imageClassName}
            />
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselPrevious className="left-3" aria-label={t("previousImage")} />
      <CarouselNext className="right-3" aria-label={t("nextImage")} />
    </Carousel>
  );
}
