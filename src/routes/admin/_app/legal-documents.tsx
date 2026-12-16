import { createFileRoute } from "@tanstack/react-router";

import { LegalDocumentsPage } from "@/features/legal-documents/admin/legal-documents-page.tsx";

export const Route = createFileRoute("/admin/_app/legal-documents")({
  component: LegalDocumentsPage,
});
