import { RouteError } from "@better-rest/server";
import * as z from "zod";

import { storeRoute } from "@/server/base.ts";
import { resolveLocalizedFields } from "@/server/localized-fields.ts";

const LegalDocumentKeySchema = z.enum([
  "PRIVACY_NOTICE",
  "TERMS_OF_SALE",
  "RETURNS_AND_CANCELLATION",
  "CONTACT_INFORMATION",
]);

export const legalDocumentsRoutes = {
  getByKey: storeRoute
    .get("/legal-documents/:key")
    .meta({ access: "PUBLIC" })
    .params(z.object({ key: LegalDocumentKeySchema }))
    .handler(async ({ params, context }) => {
      const document = await context.db.query.legalDocument.findFirst({
        where: { key: params.key },
      });
      if (!document) throw new RouteError("NOT_FOUND", { status: 404 });

      return resolveLocalizedFields(
        {
          key: document.key,
          title: document.title,
          content: document.content,
          createdAt: document.createdAt,
          updatedAt: document.updatedAt,
        },
        context.locale,
      );
    }),
};
