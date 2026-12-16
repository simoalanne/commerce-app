import type { InferClientResponse } from "@better-rest/core";
import { useTranslations } from "use-intl";

import { Markdown } from "@/components/markdown.tsx";
import { formatDate } from "@/lib/i18n.ts";
import type { storeClient } from "@/lib/store-api.ts";

type LegalDocument = InferClientResponse<typeof storeClient.legalDocuments.getByKey>["body"];

export function LegalDocumentPage({ document }: { document: LegalDocument }) {
  const t = useTranslations("legalDocument");

  return (
    <article className="mx-auto flex max-w-2xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight">{document.title}</h1>
        <p className="text-sm text-muted-foreground">
          {t("lastUpdated", { date: formatDate(document.updatedAt) })}
        </p>
      </header>
      <Markdown>{document.content}</Markdown>
    </article>
  );
}
