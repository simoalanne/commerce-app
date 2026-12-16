import { adminRoute, adminTxRoute } from "@/server/base.ts";
import { storeSettingsTable } from "@/server/db/schema.ts";

import { SettingsFormSchema } from "./settings-form.ts";
import { getSettings } from "./settings.ts";

export const settingsRoutes = {
  get: adminRoute.get("/settings").handler(({ context }) => getSettings(context.db)),

  update: adminTxRoute
    .put("/settings")
    .body(SettingsFormSchema)
    .handler(async ({ body, context }) => {
      await context.db
        .insert(storeSettingsTable)
        .values(body)
        .onConflictDoUpdate({ target: storeSettingsTable.id, set: body });
    }),
};
