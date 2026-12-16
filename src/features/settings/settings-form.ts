import * as z from "zod";

const color = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, "Must be a hex color like #22c55e")
  .nullable();
const text = z.string().trim().min(1, "Required").max(255);

/** Everything an admin can change. Currency and VAT apply to new orders. */
export const SettingsFormSchema = z.object({
  storeName: text,
  tagline: text,
  primaryColor: color,
  primaryForegroundColor: color,
  legalName: text,
  businessId: text,
  vatId: text.nullable(),
  address: text,
  contactEmail: z.email(),
  contactPhone: text,
  currency: z.string().regex(/^[A-Z]{3}$/, "Must be a currency code like EUR"),
  vatRate: z.int().min(0).max(100),
  defaultMarkupPercent: z.int().min(0).max(1000),
  pendingOrderExpiryMinutes: z
    .int()
    .min(1)
    .max(24 * 60),
  orderShipDelaySeconds: z.int().min(0),
  reviewInvitationDelaySeconds: z.int().min(0).nullable(),
  notifyNewOrders: z.boolean(),
});
