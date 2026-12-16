import { RouteError } from "@better-rest/server";
import { eq } from "drizzle-orm";
import * as z from "zod";

import { WebhookSubscriptionFormSchema } from "@/features/webhooks/webhook-form.ts";
import { adminRoute, adminTxRoute } from "@/server/base.ts";
import { webhookSubscriptionTable } from "@/server/db/schema.ts";
import tryDeleteEntity from "@/server/db/try-delete-entity.ts";
import { EntityInUse } from "@/server/errors.ts";

const idParams = z.object({ id: z.coerce.number<number>().int().positive() });

export const webhooksRoutes = {
  getAll: adminRoute.get("/webhooks").handler(
    async ({ context }) =>
      await context.db.query.webhookSubscription.findMany({
        orderBy: {
          id: "asc",
        },
      }),
  ),

  getById: adminRoute
    .get("/webhooks/:id")
    .params(idParams)
    .handler(async ({ params, context }) => {
      const subscription = await context.db.query.webhookSubscription.findFirst({
        where: { id: params.id },
      });
      if (!subscription) throw new RouteError("NOT_FOUND", { status: 404 });
      return subscription;
    }),

  create: adminTxRoute
    .post("/webhooks")
    .body(WebhookSubscriptionFormSchema)
    .handler(async ({ body, context }) => {
      const [subscription] = await context.db
        .insert(webhookSubscriptionTable)
        .values(body)
        .returning();

      return { id: subscription.id };
    }),

  update: adminTxRoute
    .put("/webhooks/:id")
    .params(idParams)
    .body(WebhookSubscriptionFormSchema)
    .handler(async ({ params, body, context }) => {
      const [updated] = await context.db
        .update(webhookSubscriptionTable)
        .set(body)
        .where(eq(webhookSubscriptionTable.id, params.id))
        .returning({ id: webhookSubscriptionTable.id });
      if (!updated) throw new RouteError("NOT_FOUND", { status: 404 });
    }),

  delete: adminTxRoute
    .delete("/webhooks/:id")
    .params(idParams)
    .error(EntityInUse)
    .handler(async ({ params, context }) => {
      const [deleted] = await tryDeleteEntity(() =>
        context.db
          .delete(webhookSubscriptionTable)
          .where(eq(webhookSubscriptionTable.id, params.id))
          .returning(),
      );
      if (!deleted) throw new RouteError("NOT_FOUND", { status: 404 });
    }),

  getOptionsForForm: adminRoute.get("/webhooks/options-for-form").handler(async ({ context }) => {
    const subscriptions = await context.db.query.webhookSubscription.findMany({
      columns: {
        id: true,
        event: true,
      },
      orderBy: {
        id: "asc",
      },
    });

    return subscriptions.map(({ id, event }) => ({
      id,
      name: event,
    }));
  }),
};
