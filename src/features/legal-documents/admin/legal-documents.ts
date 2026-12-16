import type * as z from "zod";

import type { LegalDocumentKeySchema } from "../legal-document-form.ts";

export type LegalDocumentKey = z.infer<typeof LegalDocumentKeySchema>;

export const legalDocuments: { key: LegalDocumentKey; title: string; description: string }[] = [
  {
    key: "TERMS_OF_SALE",
    title: "Terms of sale",
    description: "The main checkout document customers accept when they place an order.",
  },
  {
    key: "RETURNS_AND_CANCELLATION",
    title: "Returns and cancellation",
    description: "A focused explanation of returns, refunds, and cancellation rights.",
  },
  {
    key: "PRIVACY_NOTICE",
    title: "Privacy notice",
    description: "How customer and account data is collected, processed, and retained.",
  },
  {
    key: "CONTACT_INFORMATION",
    title: "Contact information",
    description: "The canonical business contact page linked from checkout and footer areas.",
  },
];
