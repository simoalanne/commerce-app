import * as z from "zod";

import { adminRoute, adminTxRoute } from "@/server/base.ts";
import { adminAccountTable } from "@/server/db/schema.ts";

import { AlreadyAdmin, UserNotFound } from "./admins-errors.ts";

export const adminsRoutes = {
  /** The signed-in admin. Fails for anyone else, which is how the admin knows to sign in. */
  getSession: adminRoute.get("/session").handler(async ({ context }) => {
    const user = await context.db.query.user.findFirst({
      where: { id: context.admin.userId },
      columns: { name: true, email: true, createdAt: true },
    });
    if (!user) throw new Error(`User of admin ${context.admin.id} not found`);

    return { ...user, createdAt: user.createdAt.toISOString() };
  }),

  grantAdmin: adminTxRoute
    .post("/admins/grant")
    .body(z.object({ email: z.string().trim().toLowerCase().min(1) }))
    .error(UserNotFound)
    .error(AlreadyAdmin)
    .handler(async ({ body, context }) => {
      const user = await context.db.query.user.findFirst({
        where: { email: body.email },
        columns: { id: true },
        with: { adminAccount: { columns: { id: true } } },
      });
      if (!user) throw new UserNotFound();
      if (user.adminAccount) throw new AlreadyAdmin();

      await context.db.insert(adminAccountTable).values({ userId: user.id });
    }),
};
