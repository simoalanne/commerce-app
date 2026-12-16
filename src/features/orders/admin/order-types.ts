import type { InferClientResponse } from "@better-rest/core";

import type { adminApi } from "@/lib/admin-api.ts";

export type OrderRow = InferClientResponse<typeof adminApi.orders.getAll.fetch>["body"][number];
export type OrderDetail = InferClientResponse<typeof adminApi.orders.getById.fetch>["body"];

export type OrderStatus = OrderRow["status"];

export const orderStatusVariant: Record<OrderStatus, "default" | "secondary"> = {
  PAID: "default",
  SHIPPED: "secondary",
};
