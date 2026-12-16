import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslations } from "use-intl";

import { legalDocumentLinks } from "@/features/legal-documents/legal-document-links.ts";
import { useSettings } from "@/features/settings/use-settings.ts";

const linkClassName = "w-fit text-muted-foreground hover:text-foreground hover:underline";

export function StoreFooter() {
  const t = useTranslations("footer");
  const settings = useSettings();

  return (
    <footer className="border-t bg-muted/50 text-sm">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-12 px-4 pt-16 pb-24 sm:px-6 lg:flex-row lg:justify-between">
        <div className="flex max-w-md flex-col gap-3">
          <p className="font-heading text-4xl font-semibold tracking-tight">{settings.storeName}</p>
          <p className="text-lg text-balance text-muted-foreground">{settings.tagline}</p>
        </div>
        <div className="grid gap-10 sm:grid-cols-3 lg:gap-16">
          <nav aria-label={t("shop")}>
            <FooterColumn title={t("shop")}>
              <Link to="/products" className={linkClassName}>
                {t("allProducts")}
              </Link>
              <Link to="/vendors" className={linkClassName}>
                {t("vendors")}
              </Link>
            </FooterColumn>
          </nav>
          <nav aria-label={t("information")}>
            <FooterColumn title={t("information")}>
              {legalDocumentLinks.map(({ slug, label }) => (
                <Link key={slug} to="/legal/$slug" params={{ slug }} className={linkClassName}>
                  {t(label)}
                </Link>
              ))}
            </FooterColumn>
          </nav>
          <address className="text-muted-foreground not-italic">
            <FooterColumn title={t("contact")}>
              <p>{settings.legalName}</p>
              <p>{t("businessId", { id: settings.businessId })}</p>
              <p>{settings.address}</p>
              <a href={`mailto:${settings.contactEmail}`} className={linkClassName}>
                {settings.contactEmail}
              </a>
              <p>{settings.contactPhone}</p>
            </FooterColumn>
          </address>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2.5">
      <p className="font-medium text-foreground">{title}</p>
      {children}
    </div>
  );
}
