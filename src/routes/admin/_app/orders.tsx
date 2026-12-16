import { createFileRoute } from "@tanstack/react-router";
import * as z from "zod";

import { OrdersPage } from "@/features/orders/admin/orders-page.tsx";

const OrdersSearchSchema = z.object({
  customerId: z.number().int().positive().optional().catch(undefined),
  customerName: z.string().optional().catch(undefined),
});

export const Route = createFileRoute("/admin/_app/orders")({
  validateSearch: OrdersSearchSchema,
  component: OrdersPage,
});
