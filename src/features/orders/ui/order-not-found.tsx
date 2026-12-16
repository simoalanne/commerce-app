import { PackageXIcon } from "lucide-react";
import { useTranslations } from "use-intl";

import { ButtonLink } from "@/components/button-link.tsx";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/shadcn/empty";

export function OrderNotFound() {
  const t = useTranslations("notFound");

  return (
    <Empty className="min-h-96">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <PackageXIcon />
        </EmptyMedia>
        <EmptyTitle>{t("order")}</EmptyTitle>
        <EmptyDescription>{t("orderHint")}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <ButtonLink variant="outline" to="/products">
          {t("toProducts")}
        </ButtonLink>
      </EmptyContent>
    </Empty>
  );
}
