import { createFileRoute } from "@tanstack/react-router";
import * as z from "zod";

import { ProductsPage } from "@/features/catalog/admin/products-page.tsx";

export const Route = createFileRoute("/admin/_app/products")({
  validateSearch: z.object({ vendorId: z.coerce.number<number>().int().positive().optional() }),
  component: ProductsPage,
});
