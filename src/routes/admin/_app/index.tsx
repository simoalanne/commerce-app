import { createFileRoute } from "@tanstack/react-router";
import * as z from "zod";

import { SummaryPage } from "@/features/summary/admin/summary-page.tsx";

const SearchSchema = z.object({
  days: z
    .union([z.literal(7), z.literal(30), z.literal(90)])
    .optional()
    .catch(undefined),
});

export const Route = createFileRoute("/admin/_app/")({
  validateSearch: SearchSchema,
  component: SummaryPage,
});
