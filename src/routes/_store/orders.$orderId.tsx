import { RouteError } from "@better-rest/core";
import { createFileRoute, notFound } from "@tanstack/react-router";
import * as z from "zod";

import { OrderNotFound } from "@/features/orders/ui/order-not-found.tsx";
import { OrderPage } from "@/features/orders/ui/order-page.tsx";
import { translate } from "@/lib/i18n.ts";
import { privatePageMetadata } from "@/lib/page-metadata.ts";
import { storeApi } from "@/lib/store-api.ts";

const OrderId = z.coerce.number<string>().int().positive();

export const Route = createFileRoute("/_store/orders/$orderId")({
  loader: async ({ context: { queryClient }, params }) => {
    const orderId = OrderId.safeParse(params.orderId);
    if (!orderId.success) throw notFound();

    await queryClient
      .fetchQuery(
        storeApi.orders.getById.queryOptions({ request: { params: { orderId: orderId.data } } }),
      )
      .catch((error: unknown) => {
        throw error instanceof RouteError && error.status === 404 ? notFound() : error;
      });
    return { orderId: orderId.data };
  },
  head: ({ match, params }) =>
    privatePageMetadata(
      translate("order.title", { id: params.orderId }),
      match.context.settings.storeName,
    ),
  component: () => <OrderPage {...Route.useLoaderData()} />,
  notFoundComponent: OrderNotFound,
});
