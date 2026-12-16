import { createFileRoute } from "@tanstack/react-router";
import * as z from "zod";

import { CustomersPage } from "@/features/customers/admin/customers-page.tsx";

const CustomersSearchSchema = z.object({
  customerId: z.number().int().positive().optional().catch(undefined),
  customerName: z.string().optional().catch(undefined),
});

export const Route = createFileRoute("/admin/_app/customers/")({
  validateSearch: CustomersSearchSchema,
  component: CustomersPage,
});
