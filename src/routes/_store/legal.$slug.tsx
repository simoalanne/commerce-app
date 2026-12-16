import { RouteError } from "@better-rest/core";
import { createFileRoute, notFound } from "@tanstack/react-router";

import { legalDocumentLinks } from "@/features/legal-documents/legal-document-links.ts";
import { LegalDocumentPage } from "@/features/legal-documents/ui/legal-document-page.tsx";
import { pageMetadata } from "@/lib/page-metadata.ts";
import { storeApi } from "@/lib/store-api.ts";

export const Route = createFileRoute("/_store/legal/$slug")({
  loader: async ({ context: { queryClient }, params: { slug } }) => {
    const link = legalDocumentLinks.find((candidate) => candidate.slug === slug);
    if (!link) throw notFound();

    const { body: document } = await queryClient
      .ensureQueryData(
        storeApi.legalDocuments.getByKey.queryOptions({ request: { params: { key: link.key } } }),
      )
      .catch((error: unknown) => {
        throw error instanceof RouteError && error.status === 404 ? notFound() : error;
      });
    return { document };
  },
  head: ({ match, loaderData, params }) =>
    pageMetadata({
      settings: match.context.settings,
      title: loaderData?.document.title,
      path: `/legal/${params.slug}`,
    }),
  component: () => <LegalDocumentPage {...Route.useLoaderData()} />,
});
