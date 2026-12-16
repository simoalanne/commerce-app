import { createFileRoute } from "@tanstack/react-router";
import * as z from "zod";

import { CheckoutPage } from "@/features/checkout/ui/checkout-page.tsx";
import { translate } from "@/lib/i18n.ts";
import { privatePageMetadata } from "@/lib/page-metadata.ts";
import { storeApi } from "@/lib/store-api.ts";

export const Route = createFileRoute("/_store/checkout")({
  validateSearch: z.object({ payment: z.literal("canceled").optional().catch(undefined) }),
  loader: async ({ context: { queryClient } }) => {
    const { body: paymentMethods } = await queryClient.ensureQueryData(
      storeApi.checkout.getPaymentMethods.queryOptions(),
    );
    return { paymentMethods };
  },
  head: ({ match }) =>
    privatePageMetadata(translate("checkout.title"), match.context.settings.storeName),
  component: () => (
    <CheckoutPage
      {...Route.useLoaderData()}
      isCanceled={Route.useSearch().payment === "canceled"}
    />
  ),
});
