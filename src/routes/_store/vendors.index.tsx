import { createFileRoute } from "@tanstack/react-router";

import { VendorListPage } from "@/features/catalog/ui/vendor-list-page.tsx";
import { translate } from "@/lib/i18n.ts";
import { pageMetadata } from "@/lib/page-metadata.ts";
import { storeApi } from "@/lib/store-api.ts";

export const Route = createFileRoute("/_store/vendors/")({
  loader: async ({ context: { queryClient } }) => {
    const { body } = await queryClient.ensureQueryData(storeApi.vendors.getAll.queryOptions());
    return { vendors: body };
  },
  head: ({ match }) =>
    pageMetadata({
      settings: match.context.settings,
      title: translate("vendors.title"),
      description: translate("vendors.description"),
      path: "/vendors",
    }),
  component: () => <VendorListPage {...Route.useLoaderData()} />,
});
