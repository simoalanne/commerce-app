import { RouteError } from "@better-rest/server";
import { eq } from "drizzle-orm";
import * as z from "zod";

import { ContactSubmissionStatusSchema } from "@/features/contact/contact-submission-status.ts";
import { adminRoute, adminTxRoute } from "@/server/base.ts";
import { contactSubmissionTable } from "@/server/db/schema.ts";

const idParams = z.object({ id: z.coerce.number<number>().int().positive() });

const contactSubmissionColumns = {
  id: true,
  topic: true,
  name: true,
  email: true,
  phone: true,
  message: true,
  locale: true,
  status: true,
  createdAt: true,
  updatedAt: true,
} as const;

export const contactSubmissionsRoutes = {
  getAll: adminRoute.get("/contact-submissions").handler(async ({ context }) => {
    const submissions = await context.db.query.contactSubmission.findMany({
      orderBy: {
        createdAt: "desc",
      },
      columns: contactSubmissionColumns,
    });

    return submissions.map(({ createdAt, updatedAt, ...rest }) => ({
      ...rest,
      createdAt,
      updatedAt,
    }));
  }),

  getById: adminRoute
    .get("/contact-submissions/:id")
    .params(idParams)
    .handler(async ({ params, context }) => {
      const submission = await context.db.query.contactSubmission.findFirst({
        where: { id: params.id },
        columns: contactSubmissionColumns,
      });
      if (!submission) throw new RouteError("NOT_FOUND", { status: 404 });
      const { createdAt, updatedAt, ...rest } = submission;

      return {
        ...rest,
        createdAt,
        updatedAt,
      };
    }),

  updateStatus: adminTxRoute
    .put("/contact-submissions/:id/status")
    .params(idParams)
    .body(z.object({ status: ContactSubmissionStatusSchema }))
    .handler(async ({ params, body, context }) => {
      const [updated] = await context.db
        .update(contactSubmissionTable)
        .set({ status: body.status })
        .where(eq(contactSubmissionTable.id, params.id))
        .returning({ id: contactSubmissionTable.id });
      if (!updated) throw new RouteError("NOT_FOUND", { status: 404 });
    }),
};
