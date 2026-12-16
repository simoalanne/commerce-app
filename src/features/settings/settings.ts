import type { Db } from "@/server/db/client.ts";
import type { OrderInvoiceDetails } from "@/server/db/json.ts";
import { storeSettingsTable } from "@/server/db/schema.ts";

export type StoreSettings = typeof storeSettingsTable.$inferSelect;

/** Placeholder business facts, until the settings page or the seed changes them. */
const defaultSettings: typeof storeSettingsTable.$inferInsert = {
  storeName: "Acme",
  tagline: "Everyday goods from independent makers",
  legalName: "Acme Inc.",
  businessId: "0000000-0",
  address: "1 Example Street, 00000 Example City",
  contactEmail: "hello@example.com",
  contactPhone: "+1 555 0100",
  vatRate: 20,
};

/** The settings row, created with placeholders in an empty database. */
export const getSettings = async (db: Db): Promise<StoreSettings> => {
  const settings = await db.query.storeSettings.findFirst();
  if (settings) return settings;

  await db.insert(storeSettingsTable).values(defaultSettings).onConflictDoNothing();
  const created = await db.query.storeSettings.findFirst();
  if (!created) throw new Error("Store settings row is missing");
  return created;
};

/** The seller as it is on the day of the order, stored with it for receipts. */
export const getInvoiceDetails = (settings: StoreSettings): OrderInvoiceDetails => ({
  seller: {
    name: settings.legalName,
    businessId: settings.businessId,
    vatId: settings.vatId,
    address: settings.address,
  },
});
