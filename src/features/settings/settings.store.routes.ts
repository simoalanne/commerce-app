import { storeRoute } from "@/server/base.ts";

import { getSettings } from "./settings.ts";

export const settingsRoutes = {
  /** What every store page needs to know about the store. */
  get: storeRoute
    .get("/settings")
    .meta({ access: "PUBLIC" })
    .handler(async ({ context: { db, env, assistantModel } }) => {
      const settings = await getSettings(db);

      return {
        storeName: settings.storeName,
        tagline: settings.tagline,
        primaryColor: settings.primaryColor,
        primaryForegroundColor: settings.primaryForegroundColor,
        legalName: settings.legalName,
        businessId: settings.businessId,
        address: settings.address,
        contactEmail: settings.contactEmail,
        contactPhone: settings.contactPhone,
        currency: settings.currency,
        vatRate: settings.vatRate,
        pendingOrderExpiryMinutes: settings.pendingOrderExpiryMinutes,
        publicUrl: env.PUBLIC_URL,
        demoMode: env.DEMO_MODE,
        assistantEnabled: assistantModel !== null,
      };
    }),
};
