import { createFileRoute } from "@tanstack/react-router";

import { ContactSubmissionsPage } from "@/features/contact/admin/contact-submissions-page.tsx";

export const Route = createFileRoute("/admin/_app/customers/contact-submissions")({
  component: ContactSubmissionsPage,
});
