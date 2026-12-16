import { StoreIcon } from "lucide-react";
import { useTranslations } from "use-intl";

import { ButtonLink } from "@/components/button-link.tsx";
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/shadcn/empty";

export function VendorNotFound() {
  const t = useTranslations("notFound");

  return (
    <Empty className="min-h-96">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <StoreIcon />
        </EmptyMedia>
        <EmptyTitle>{t("vendor")}</EmptyTitle>
      </EmptyHeader>
      <EmptyContent>
        <ButtonLink variant="outline" to="/vendors">
          {t("toVendors")}
        </ButtonLink>
      </EmptyContent>
    </Empty>
  );
}
