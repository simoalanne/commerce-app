import { Link } from "@tanstack/react-router";
import { useTranslations } from "use-intl";

import { legalDocumentLinks } from "@/features/legal-documents/legal-document-links.ts";
import { useSettings } from "@/features/settings/use-settings.ts";

export function StoreFooter() {
  const t = useTranslations("footer");
  const settings = useSettings();

  return (
    <footer className="mt-16 border-t bg-muted/40 text-sm">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3 sm:px-6">
        <div className="flex flex-col gap-1">
          <p className="font-semibold">{settings.storeName}</p>
          <p className="text-muted-foreground">{settings.tagline}</p>
        </div>
        <nav aria-label={t("navigation")} className="flex flex-col gap-2">
          <p className="font-medium">{t("information")}</p>
          {legalDocumentLinks.map(({ slug, label }) => (
            <Link
              key={slug}
              to="/legal/$slug"
              params={{ slug }}
              className="w-fit text-muted-foreground hover:text-foreground hover:underline"
            >
              {t(label)}
            </Link>
          ))}
        </nav>
        <address className="flex flex-col gap-1 text-muted-foreground not-italic">
          <p className="font-medium text-foreground">{t("contact")}</p>
          <p>{settings.legalName}</p>
          <p>{t("businessId", { id: settings.businessId })}</p>
          <p>{settings.address}</p>
          <a href={`mailto:${settings.contactEmail}`} className="w-fit hover:underline">
            {settings.contactEmail}
          </a>
          <p>{settings.contactPhone}</p>
        </address>
      </div>
    </footer>
  );
}
