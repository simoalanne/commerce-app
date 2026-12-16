import * as z from "zod";

import {
  LegalDocumentKeySchema,
  LegalDocumentUpsertSchema,
} from "@/features/legal-documents/legal-document-form.ts";
import { adminRoute, adminTxRoute } from "@/server/base.ts";
import { legalDocumentTable } from "@/server/db/schema.ts";
import { resolveLocalizedFields } from "@/server/localized-fields.ts";
import { mergeLocalizedString, toLocalizedString } from "@/server/localized-object.ts";

export const legalDocumentsRoutes = {
  get: adminRoute
    .get("/legal-documents")
    .query(z.object({ key: LegalDocumentKeySchema }))
    .handler(async ({ query, context }) => {
      const document = await context.db.query.legalDocument.findFirst({
        where: { key: query.key },
      });

      return resolveLocalizedFields(
        document
          ? {
              key: document.key,
              title: document.title,
              content: document.content,
              createdAt: document.createdAt,
              updatedAt: document.updatedAt,
            }
          : null,
        context.locale,
      );
    }),

  upsert: adminTxRoute
    .put("/legal-documents")
    .body(LegalDocumentUpsertSchema)
    .handler(async ({ body, context }) => {
      const existingDocument = await context.db.query.legalDocument.findFirst({
        where: { key: body.key },
        columns: {
          title: true,
          content: true,
        },
      });

      const [document] = await context.db
        .insert(legalDocumentTable)
        .values({
          key: body.key,
          title: toLocalizedString(body.title, context.locale),
          content: toLocalizedString(body.content, context.locale),
        })
        .onConflictDoUpdate({
          target: legalDocumentTable.key,
          set: {
            title: mergeLocalizedString(
              existingDocument?.title ?? null,
              body.title,
              context.locale,
            ),
            content: mergeLocalizedString(
              existingDocument?.content ?? null,
              body.content,
              context.locale,
            ),
          },
        })
        .returning();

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
